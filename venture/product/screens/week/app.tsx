// The week's screen inside Claude, ChatGPT or another AI app, through the standard MCP Apps API only
// (@modelcontextprotocol/ext-apps). It reaches nothing but the AI app, which calls Ledger Desk's server as
// the signed-in person. My co-founder's draft of 30 December 2026.
import type { App } from "@modelcontextprotocol/ext-apps/react";
import { useApp, useHostStyles } from "@modelcontextprotocol/ext-apps/react";
import type { CallToolResult } from "@modelcontextprotocol/server";
import { StrictMode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import type { DraftAnswer, WeekData } from "../../src/screens/data";
import { nothingCameIn, WENT_WRONG } from "../../src/screens/words";
import { type Failed, type Result, type ScreenActions, WeekScreen } from "./WeekScreen";

const wordsOf = (result: CallToolResult) => result.content.map((part) => (part.type === "text" ? part.text : "")).join(" ").trim();
const isWeek = (value: unknown): value is WeekData => typeof value === "object" && value !== null && Array.isArray((value as WeekData).questions) && Array.isArray((value as WeekData).payments);

// Whose week it is: its address on Ledger Desk's page names the company. An old chat's answer may name none.
const companyOf = ({ page }: WeekData) => new URLSearchParams(page.split("#")[1] ?? "").get("company") ?? undefined;
const MOVED = "Your app is connected to another company now, so nothing can be sent from this screen. To finish this week, open it on Ledger Desk's page, or connect your app for this week's company again.";

type Answer<T> = { ok: true; data: T } | Failed;
async function ask<T>(app: App, name: string, given: Record<string, unknown>): Promise<Answer<T>> {
	const result = await app.callServerTool({ name, arguments: given });
	if (!result.isError) return { ok: true, data: result.structuredContent as T };
	const words = wordsOf(result);
	// Ledger Desk gives a reason when it refuses. Without one, or when it failed itself, what became of the call
	// isn't known, as when no answer comes.
	if (words === "" || words.startsWith(WENT_WRONG)) throw new Error(words);
	return { ok: false, refused: true, words };
}

// Reads the week shown here again: the week, the reason it can't be read, or that the app is connected to
// another company now, which may have the same week, with the same questions. Something came in for this
// week, or it wouldn't be shown, so a company where nothing did is another one too.
async function read(app: App, week: string, company: string | undefined): Promise<{ data: WeekData } | { moved: true } | { words: string }> {
	const now = await ask<unknown>(app, "list_open_questions", { week }).catch(() => undefined);
	if (now?.ok === false) return now.words === nothingCameIn(week) ? { moved: true } : { words: now.words };
	if (now === undefined || !isWeek(now.data)) return { words: "Ledger Desk didn't answer: try again in a moment." };
	const theirs = companyOf(now.data);
	return company !== undefined && theirs !== undefined && theirs !== company ? { moved: true } : { data: now.data };
}

interface Shown {
	// The week read last was another company's.
	moved: boolean;
	// The questions answered on this screen so far, and those of them answered too late for any check.
	answered: { recorded: Set<string>; late: Set<string> };
	sayMoved(moved: boolean): void;
	sayLink(link: string): void;
	sending(): void;
	readAgain(): void;
}

function actionsFor(app: App, data: WeekData, { moved, answered, sayMoved, sayLink, sending, readAgain }: Shown): ScreenActions {
	const call = <T,>(name: string, given: Record<string, unknown>) => ask<T>(app, name, { week: data.week, ...given });
	// Why nothing may go to this week now, if so. The app can be connected to another company while this screen
	// stays open, so the week is read first.
	async function whyNot(): Promise<string | undefined> {
		const now = await read(app, data.week, companyOf(data));
		if ("words" in now) return now.words;
		sayMoved("moved" in now);
		return "moved" in now ? MOVED : undefined;
	}
	// The person sees where a link goes and opens it themselves if the app can't, or won't, open it.
	async function open(url: string) {
		const opened = app.getHostCapabilities()?.openLinks === undefined ? undefined : await app.openLink({ url }).catch(() => undefined);
		if (opened === undefined || opened.isError) sayLink(url);
	}
	return {
		async save(draft: DraftAnswer) {
			// A Send always asks first. A draft does only once another company's week came back.
			const why = moved ? await whyNot() : undefined;
			if (why !== undefined) return { ok: false, refused: true, words: why };
			const kept = await call("save_answer_draft", { ...draft });
			if (kept.ok) return kept;
			// Refused by this week's company, or by another one the app is connected to now?
			const moving = (await whyNot()) === MOVED;
			// Its question may have an answer from elsewhere, which the week read again shows.
			readAgain();
			return moving ? { ...kept, words: MOVED } : kept;
		},
		async send(sendId, answers) {
			// What was read before this press is old from here on.
			sending();
			const why = await whyNot();
			if (why !== undefined) return { ok: false, words: `Nothing was sent this time. ${why}` };
			const sent = await call<{ results: Result[]; open?: number }>("send_answers", { sendId, answers }).catch((error) => {
				// Only the reply may be lost: the week read again shows which answers arrived.
				readAgain();
				throw error;
			});
			if (!sent.ok) return sent;
			// The next questions, and what was answered elsewhere.
			readAgain();
			const kept = sent.data.results.filter(({ status }) => status === "recorded");
			for (const { question, late } of kept) {
				answered.recorded.add(question);
				if (late) answered.late.add(question);
			}
			// Tells the chat how it went, never what was answered. It keeps only the last note, so each one holds
			// every answer sent from here, by its question's ID: the chat was given only the first questions, and
			// can't change the answer to one it doesn't know.
			if (kept.length > 0 && app.getHostCapabilities()?.updateModelContext !== undefined) {
				const [many, late] = [answered.recorded.size, answered.late.size];
				const text = [
					`On Ledger Desk's screen the user has sent ${many} ${many === 1 ? "answer" : "answers"} for ${data.week} so far.`,
					many === 1 ? "It is recorded: don't record it again." : "They are recorded: don't record them again.",
					`${many === 1 ? "Its question" : "Their questions"}: ${[...answered.recorded].join(", ")}. If the user asks to change ${many === 1 ? "it, use record_answer with that ID." : "one, use record_answer with its ID."}`,
					...(late === 0 ? [] : [`${late === many ? (many === 1 ? "It" : "They") : `${late} of them`} came after this week's checks, so no check will read ${late === 1 ? "it" : "them"}.`]),
					...(sent.data.open === undefined ? [] : [`Still without an answer: ${sent.data.open}.`]),
				].join(" ");
				// Nobody waits for the chat to take it.
				void app.updateModelContext({ content: [{ type: "text", text }] }).catch(() => undefined);
			}
			return { ok: true, ...sent.data };
		},
		openPage: () => open(data.page),
		async openReview() {
			const why = await whyNot();
			const link = why !== undefined ? { ok: false as const, words: why } : await call<{ link: string }>("get_review_link", {}).catch((): Failed => ({ ok: false, words: "The review link couldn't be made. Try again, or ask for it in the chat." }));
			if (link.ok) await open(link.data.link);
			// That line stands under the buttons already.
			else if (link.words !== MOVED) sayLink(link.words);
		},
	};
}

function Shell() {
	const [data, setData] = useState<WeekData>();
	const [problem, setProblem] = useState("");
	const [link, setLink] = useState("");
	// Which week the AI app opened here, and whose. What is typed for one never moves to another.
	const [opened, setOpened] = useState("");
	// Why the week shown may be old: it couldn't be read again, or another company's came back.
	const [old, setOld] = useState<"" | "unread" | "moved">("");
	const { app, error } = useApp({
		appInfo: { name: "Ledger Desk week", version: "1.0.0" },
		capabilities: {},
		onAppCreated: (created) => {
			created.addEventListener("toolresult", (result) => {
				const read = result.structuredContent;
				if (result.isError || !isWeek(read)) return setProblem(wordsOf(result as CallToolResult) || "Ledger Desk couldn't show this week.");
				setData(read);
				setOpened(`${read.week} ${companyOf(read) ?? ""}`);
			});
			created.addEventListener("toolcancelled", () => setProblem("This was stopped before the week arrived. Ask again to see it."));
		},
	});
	useHostStyles(app, app?.getHostContext());

	// An old chat shows the answer it was given then, so the week is read again once, for what is open now
	// and for a draft begun elsewhere. If that fails, or another company's week comes back, what the chat gave
	// stays, and the screen says so.
	const week = data?.week;
	const company = data === undefined ? undefined : companyOf(data);
	const newest = useRef(0);
	const readAgain = useCallback(() => {
		if (app === null || week === undefined || app.getHostCapabilities()?.serverTools === undefined) return;
		// Only the newest reading counts, and none that began before the last Send.
		const mine = ++newest.current;
		void read(app, week, company).then((now) => {
			if (mine !== newest.current) return;
			if (!("data" in now)) return setOld("moved" in now ? "moved" : "unread");
			setOld("");
			setData(now.data);
		});
	}, [app, week, company]);
	useEffect(readAgain, [readAgain]);

	const answered = useMemo(() => ({ recorded: new Set<string>(), late: new Set<string>() }), [opened]);
	const moved = old === "moved";
	const actions = useMemo(() => (app === null || data === undefined ? undefined : actionsFor(app, data, { moved, answered, sayMoved: (is) => setOld((now) => (is ? "moved" : now === "moved" ? "" : now)), sayLink: setLink, sending: () => void newest.current++, readAgain })), [app, data, moved, answered, readAgain]);
	if (data !== undefined && actions !== undefined) {
		return (
			<main>
				<WeekScreen key={opened} data={data} actions={actions} />
				{moved && (
					<p className="ld ld-link" role="status">
						{MOVED}
					</p>
				)}
				{old === "unread" && (
					<p className="ld ld-link" role="status">
						The week couldn't be read again, so this may be out of date.{" "}
						<button type="button" className="ld-bare" onClick={readAgain}>
							Show it again
						</button>
					</p>
				)}
				{link !== "" && (
					<p className="ld ld-link" role="status">
						{/^https?:\/\//.test(link) ? (
							<>
								Your app didn't open the page. Open it here:{" "}
								<a href={link} target="_blank" rel="noreferrer">
									{link}
								</a>
							</>
						) : (
							link
						)}
					</p>
				)}
			</main>
		);
	}
	const words = problem || (error === null ? "Opening your week…" : "This screen couldn't connect. Ask for your open questions in words instead.");
	return (
		<p className="ld ld-quiet" role="status">
			{words}
		</p>
	);
}

const root = document.getElementById("root");
if (root !== null) createRoot(root).render(<StrictMode><Shell /></StrictMode>);
