// The week's screen inside Claude, ChatGPT or another AI app, through the standard MCP Apps API only
// (@modelcontextprotocol/ext-apps). It reaches nothing but the AI app, which calls Ledger Desk's server as
// the signed-in person. My co-founder's draft of 30 December 2026.
import type { App } from "@modelcontextprotocol/ext-apps/react";
import { useApp, useHostStyles } from "@modelcontextprotocol/ext-apps/react";
import type { CallToolResult } from "@modelcontextprotocol/server";
import { StrictMode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import type { DraftAnswer, WeekData } from "../../src/screens/data";
import { type Failed, type Result, type ScreenActions, WeekScreen } from "./WeekScreen";

const wordsOf = (result: CallToolResult) => result.content.map((part) => (part.type === "text" ? part.text : "")).join(" ").trim();
const isWeek = (value: unknown): value is WeekData => typeof value === "object" && value !== null && Array.isArray((value as WeekData).questions) && Array.isArray((value as WeekData).payments);

function actionsFor(app: App, data: WeekData, sayLink: (link: string) => void, sending: () => void, readAgain: () => void): ScreenActions {
	async function call<T>(name: string, args: Record<string, unknown>): Promise<{ ok: true; data: T } | Failed> {
		const result = await app.callServerTool({ name, arguments: { week: data.week, ...args } });
		return result.isError ? { ok: false, words: wordsOf(result) || "Ledger Desk refused this." } : { ok: true, data: result.structuredContent as T };
	}
	// The person sees where a link goes and opens it themselves if the app can't, or won't, open it.
	async function open(url: string) {
		const opened = app.getHostCapabilities()?.openLinks === undefined ? undefined : await app.openLink({ url }).catch(() => undefined);
		if (opened === undefined || opened.isError) sayLink(url);
	}
	return {
		save: (draft: DraftAnswer) => call("save_answer_draft", { ...draft }),
		async send(sendId, answers) {
			// What was read before this press is old from here on.
			sending();
			const sent = await call<{ results: Result[]; open?: number }>("send_answers", { sendId, answers });
			if (!sent.ok) return sent;
			// The next questions, and what was answered elsewhere.
			readAgain();
			const kept = sent.data.results.filter(({ status }) => status === "recorded").length;
			// Tells the chat how it went, never what was answered.
			if (kept > 0 && app.getHostCapabilities()?.updateModelContext !== undefined) {
				const text = `On Ledger Desk's screen the user sent ${kept} ${kept === 1 ? "answer" : "answers"} for ${data.week}. They are recorded: don't record them again.${sent.data.open === undefined ? "" : ` Still open: ${sent.data.open}.`}`;
				await app.updateModelContext({ content: [{ type: "text", text }] }).catch(() => undefined);
			}
			return { ok: true, ...sent.data };
		},
		openPage: () => open(data.page),
		async openReview() {
			const link = await call<{ link: string }>("get_review_link", {}).catch((): Failed => ({ ok: false, words: "The review link couldn't be made. Try again, or ask for it in the chat." }));
			if (link.ok) await open(link.data.link);
			else sayLink(link.words);
		},
	};
}

function Shell() {
	const [data, setData] = useState<WeekData>();
	const [problem, setProblem] = useState("");
	const [link, setLink] = useState("");
	const { app, error } = useApp({
		appInfo: { name: "Ledger Desk week", version: "1.0.0" },
		capabilities: {},
		onAppCreated: (created) => {
			created.addEventListener("toolresult", (result) => {
				if (!result.isError && isWeek(result.structuredContent)) setData(result.structuredContent);
				else setProblem(wordsOf(result as CallToolResult) || "Ledger Desk couldn't show this week.");
			});
			created.addEventListener("toolcancelled", () => setProblem("This was stopped before the week arrived. Ask again to see it."));
		},
	});
	useHostStyles(app, app?.getHostContext());

	// An old chat shows the answer it was given then, so the week is read again once, for what is open now
	// and for a draft begun elsewhere. If that can't be done, what the chat gave stays.
	const week = data?.week;
	const newest = useRef(0);
	const readAgain = useCallback(() => {
		if (app === null || week === undefined || app.getHostCapabilities()?.serverTools === undefined) return;
		// Only the newest reading counts, and none that began before the last Send.
		const mine = ++newest.current;
		app.callServerTool({ name: "list_open_questions", arguments: { week } }).then(
			(fresh) => {
				if (mine === newest.current && !fresh.isError && isWeek(fresh.structuredContent)) setData(fresh.structuredContent);
			},
			() => undefined,
		);
	}, [app, week]);
	useEffect(readAgain, [readAgain]);

	const actions = useMemo(() => (app === null || data === undefined ? undefined : actionsFor(app, data, setLink, () => void newest.current++, readAgain)), [app, data, readAgain]);
	if (data !== undefined && actions !== undefined) {
		return (
			<main>
				<WeekScreen data={data} actions={actions} />
				{link !== "" && (
					<p className="ld ld-link" role="status">
						{/^https?:\/\//.test(link) ? (
							<a href={link} target="_blank" rel="noreferrer">
								Your app didn't open the page. Open it here.
							</a>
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
