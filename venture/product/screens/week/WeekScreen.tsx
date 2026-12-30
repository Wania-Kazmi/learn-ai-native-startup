// The week's screen (docs/screens.md): what needs a person first, the week's payments folded below. The
// same component runs inside Claude and ChatGPT (app.tsx) and on our reviewer's page (page.tsx). My
// co-founder's draft of 30 December 2026.
//
// - Bank words, file names and answers are shown as text: React never runs them, and nothing here writes HTML.
// - Nothing is recorded until "Send" is pressed. What is typed is kept as a draft meanwhile.
// - What it hides or shows is a convenience only: the server checks every call again.
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { DraftAnswer, WeekData } from "../../src/screens/data";

export type Failed = { ok: false; words: string };
export interface Result {
	question: string;
	status: "recorded" | "refused" | "unknown";
	reason?: string | undefined;
}
export interface ScreenActions {
	// Keeps one half-finished answer. With neither words nor notSure, it is removed.
	save(draft: DraftAnswer): Promise<{ ok: true } | Failed>;
	send(sendId: string, answers: DraftAnswer[]): Promise<{ ok: true; results: Result[]; open?: number | undefined } | Failed>;
	openPage?(): Promise<unknown>;
	openReview?(): Promise<unknown>;
}

type Question = WeekData["questions"][number];
type Money = { direction: "in" | "out"; amount: string; currency: string };

const MOST_CHARACTERS = 500;
const SAVE_AFTER_MS = 900;
const count = (many: number, one: string) => `${many} ${one}${many === 1 ? "" : "s"}`;
// Only commas are added: the amount stays the bank's own, digit for digit.
const money = ({ direction, amount, currency }: Money) => `${direction === "in" ? "+" : ""}${currency} ${amount.replace(/\B(?=(\d{3})+(?=\.|$))/g, ",")}`;
function day(date: string, long = false): string {
	const at = new Date(`${date}T00:00:00Z`);
	return Number.isNaN(at.getTime()) ? date : at.toLocaleDateString("en-GB", { day: "numeric", month: long ? "long" : "short", timeZone: "UTC" });
}
const given = ({ words, notSure }: DraftAnswer) => notSure === true || (words ?? "").trim() !== "";

// The questions about one payment stand together, in the order they were asked.
function byPayment(questions: readonly Question[]): { key: string; about: Question; questions: Question[] }[] {
	const groups = new Map<string, { key: string; about: Question; questions: Question[] }>();
	for (const question of questions) {
		const { payment, receiptFile } = question;
		const key = payment === undefined && receiptFile === undefined ? question.id : JSON.stringify([payment, receiptFile]);
		const group = groups.get(key);
		if (group === undefined) groups.set(key, { key, about: question, questions: [question] });
		else group.questions.push(question);
	}
	return [...groups.values()];
}

const PAYMENTS_MISSING = {
	"not-in": "This week's payments show once its bank export is in.",
	unavailable: "This week's payments can't be shown right now. Try again in a moment.",
	"not-for-this-role": "Your role sees the questions, not the payments behind them.",
} as const;

// On our reviewer's page the screen is one part of a page with a heading of its own.
export function WeekScreen({ data, actions, heading: Heading = "h1" }: { data: WeekData; actions: ScreenActions; heading?: "h1" | "h2" }) {
	const [typed, setTyped] = useState<Record<string, DraftAnswer>>({});
	const [sent, setSent] = useState<ReadonlySet<string>>(new Set());
	const [problems, setProblems] = useState<Record<string, string>>({});
	const [open, setOpen] = useState(data.open);
	const [note, setNote] = useState("");
	const [sending, setSending] = useState(false);
	const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
	const saving = useRef<Promise<unknown>>(Promise.resolve());
	// A press of Send keeps its ID until the outcome of every answer in it is known, so trying again, with
	// more answers or fewer, never records one twice.
	const press = useRef<string | undefined>(undefined);
	const busy = useRef(false);
	// The words typed before "I'm not sure" was ticked, to put back if it is unticked.
	const wordsBefore = useRef(new Map<string, string>());
	const top = useRef<HTMLDivElement>(null);
	const [arrived, setArrived] = useState(0);

	useEffect(() => setOpen(data.open), [data]);
	useEffect(() => {
		const waiting = timers.current;
		return () => waiting.forEach(clearTimeout);
	}, []);
	// After a Send, the keyboard goes on from the first answer that wasn't kept, or from the count: what it
	// stood on may be gone.
	useEffect(() => {
		if (arrived > 0) (top.current?.querySelector<HTMLElement>("[aria-invalid=true]") ?? top.current?.querySelector<HTMLElement>(".ld-count"))?.focus();
	}, [arrived]);

	const begun = useMemo(() => Object.fromEntries(data.draft.map((one) => [one.question, one])), [data]);
	const answerOf = (question: string): DraftAnswer => typed[question] ?? begun[question] ?? { question };
	const waiting = data.questions.filter(({ id }) => !sent.has(id));
	const ready = data.canAnswer ? waiting.map(({ id }) => answerOf(id)).filter(given) : [];

	function save(draft: DraftAnswer) {
		clearTimeout(timers.current.get(draft.question));
		timers.current.delete(draft.question);
		// One at a time, so an older save never lands on a newer one.
		saving.current = saving.current.then(async () => {
			const kept = await actions.save(draft).catch((): Failed => ({ ok: false, words: "Your draft couldn't be kept. Send it before you close this." }));
			if (busy.current) return;
			if (!kept.ok) setNote(kept.words);
			else if (timers.current.size === 0) setNote(given(draft) ? "Draft saved. Not sent yet." : "Draft removed.");
		});
	}
	function change(draft: DraftAnswer, now: boolean) {
		setTyped((all) => ({ ...all, [draft.question]: draft }));
		setProblems(({ [draft.question]: _gone, ...rest }) => rest);
		clearTimeout(timers.current.get(draft.question));
		setNote("Not saved yet…");
		if (now) save(draft);
		else timers.current.set(draft.question, setTimeout(() => save(draft), SAVE_AFTER_MS));
	}

	function unsure(question: string, ticked: boolean) {
		if (ticked) wordsBefore.current.set(question, answerOf(question).words ?? "");
		const words = wordsBefore.current.get(question) ?? "";
		change(ticked ? { question, notSure: true } : words === "" ? { question } : { question, words }, true);
	}

	async function send() {
		if (busy.current || ready.length === 0) return;
		busy.current = true;
		const answers = ready.map(({ question, words, notSure }): DraftAnswer => (notSure ? { question, notSure } : { question, words: (words ?? "").trim() }));
		press.current ??= crypto.randomUUID();
		setSending(true);
		setNote("Sending…");
		timers.current.forEach(clearTimeout);
		timers.current.clear();
		await saving.current;
		const done = await actions.send(press.current, answers).catch((): Failed => ({ ok: false, words: "Ledger Desk couldn't be reached. Your answers are still here: try again." }));
		busy.current = false;
		setSending(false);
		if (!done.ok) return setNote(done.words);
		const kept = done.results.filter(({ status }) => status === "recorded").map(({ question }) => question);
		if (done.results.every(({ status }) => status !== "unknown")) press.current = undefined;
		setSent((all) => new Set([...all, ...kept]));
		setProblems(Object.fromEntries(done.results.filter(({ status }) => status !== "recorded").map(({ question, reason }) => [question, reason ?? "This answer wasn't kept."])));
		setOpen((before) => done.open ?? Math.max(0, before - kept.length));
		setArrived((times) => times + 1);
		const missed = answers.length - kept.length;
		setNote(`${kept.length === 0 ? "No answer was kept." : `${count(kept.length, "answer")} sent.`}${missed === 0 ? "" : ` ${count(missed, "answer")} not kept: see below each question.`}`);
	}

	const unlisted = open - waiting.length;
	return (
		<div className="ld" ref={top}>
			<header className="ld-head">
				<Heading className="ld-title">
					Week {data.week} <span className="ld-dates">{day(data.from)} to {day(data.to)}</span>
				</Heading>
				<p className="ld-stands">{data.stands}</p>
				<p className="ld-count" tabIndex={-1}>{open === 0 ? "No questions are open." : data.canAnswer ? `${count(open, "question")} ${open === 1 ? "needs" : "need"} your answer` : count(open, "question") + " still open"}</p>
				{open === 0 && <p className="ld-quiet">{data.next}</p>}
			</header>

			{waiting.length > 0 && (
				<div className="ld-asks">
					{byPayment(waiting).map(({ key, about, questions }) => (
						<Ask key={key} about={about} questions={questions} canAnswer={data.canAnswer} answerOf={answerOf} change={change} unsure={unsure} save={save} problems={problems} busy={sending} pending={timers.current} />
					))}
				</div>
			)}
			{unlisted > 0 && <p className="ld-quiet">{count(unlisted, "more question")} {data.canAnswer ? "will show once these are answered." : "not listed here."}</p>}

			{data.canAnswer && (
				<div className="ld-send">
					{waiting.length > 0 && (
						<button type="button" className="ld-main" aria-disabled={ready.length === 0 || sending} onClick={send}>
							{ready.length === 0 ? "Send answers" : `Send ${count(ready.length, "answer")}`}
						</button>
					)}
					<p role="status" className="ld-note">
						{note}
					</p>
				</div>
			)}

			<Payments data={data} />

			{(actions.openPage !== undefined || (data.canReview && actions.openReview !== undefined)) && (
				<footer className="ld-foot">
					{data.canReview && actions.openReview !== undefined && (
						<button type="button" className="ld-main" onClick={() => void actions.openReview?.()}>
							Open the review page
						</button>
					)}
					{actions.openPage !== undefined && (
						<button type="button" className="ld-bare" onClick={() => void actions.openPage?.()}>
							Open this week on Ledger Desk's page
						</button>
					)}
				</footer>
			)}
		</div>
	);
}

interface AskProps {
	about: Question;
	questions: readonly Question[];
	canAnswer: boolean;
	answerOf(question: string): DraftAnswer;
	change(draft: DraftAnswer, now: boolean): void;
	unsure(question: string, ticked: boolean): void;
	save(draft: DraftAnswer): void;
	problems: Readonly<Record<string, string>>;
	busy: boolean;
	pending: ReadonlyMap<string, unknown>;
}

function Ask({ about, questions, canAnswer, answerOf, change, unsure, save, problems, busy, pending }: AskProps) {
	const id = useId();
	const { payment, receiptFile } = about;
	return (
		<div role="group" aria-labelledby={`${id}-about`} className="ld-ask">
			<div id={`${id}-about`} className="ld-about">
				{payment !== undefined ? (
					<>
						<span className="ld-when">{day(payment.date)}</span> <bdi className="ld-words">{payment.bankWords}</bdi> <span className="ld-money">{money(payment)}</span>
					</>
				) : (
					<bdi className="ld-words">{receiptFile ?? "This week"}</bdi>
				)}
			</div>
			{payment !== undefined && receiptFile !== undefined && (
				<p className="ld-quiet">
					Receipt: <bdi>{receiptFile}</bdi>
				</p>
			)}
			{questions.map((question) => {
				const at = `${id}-${question.id}`;
				const answer = answerOf(question.id);
				const problem = problems[question.id];
				return (
					<div key={question.id} className="ld-question">
						<label htmlFor={canAnswer ? at : undefined} id={`${at}-asks`} className="ld-asked">
							{question.asks}
						</label>
						<p id={`${at}-why`} className="ld-quiet">
							Why we ask: {question.reason}
						</p>
						{canAnswer && (
							<>
								<textarea
									id={at}
									rows={2}
									dir="auto"
									maxLength={MOST_CHARACTERS}
									value={answer.words ?? ""}
									disabled={busy}
									aria-describedby={`${at}-why${problem === undefined ? "" : ` ${at}-problem`}`}
									aria-invalid={problem !== undefined}
									onChange={(event) => change({ question: question.id, words: event.target.value }, false)}
									onBlur={() => pending.has(question.id) && save(answer)}
								/>
								<label className="ld-unsure">
									<input
										type="checkbox"
										checked={answer.notSure === true}
										disabled={busy}
										aria-describedby={`${at}-asks`}
										onChange={(event) => unsure(question.id, event.target.checked)}
									/>
									I'm not sure
								</label>
							</>
						)}
						{problem !== undefined && (
							<p id={`${at}-problem`} className="ld-problem">
								{problem}
							</p>
						)}
					</div>
				);
			})}
		</div>
	);
}

function Payments({ data }: { data: WeekData }) {
	const { payments, paymentsLeftOut, paymentsAre } = data;
	if (paymentsAre !== "listed") return <p className="ld-quiet">{PAYMENTS_MISSING[paymentsAre]}</p>;
	if (payments.length + paymentsLeftOut === 0) return null;
	return (
		<details className="ld-payments">
			<summary>The week's {count(payments.length + paymentsLeftOut, "payment")}</summary>
			<ul>
				{payments.map((payment) => (
					<li key={payment.id}>
						<span className="ld-when">{day(payment.date)}</span>
						<bdi className="ld-words">{payment.bankWords}</bdi>
						<span className="ld-money">{money(payment)}</span>
					</li>
				))}
			</ul>
			{paymentsLeftOut > 0 && <p className="ld-quiet">{count(paymentsLeftOut, "more payment")} not listed here.</p>}
		</details>
	);
}
