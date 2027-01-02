// The week's screen (docs/screens.md): what needs a person first, the week's payments folded below. The
// same component runs inside Claude and ChatGPT (app.tsx) and on our reviewer's page (page.tsx). My
// co-founder's draft of 30 December 2026.
//
// - Bank words, file names and answers are shown as text: React never runs them, and nothing here writes HTML.
// - Nothing is recorded until "Send" is pressed. What is typed is kept as a draft meanwhile.
// - What it hides or shows is a convenience only: the server checks every call again.
// - Our reviewer's page also gives it what the approval rests on (`review`): the builder's answers, what is
//   filled in for each payment, the papers as they were read, and the builder's messages.
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { DraftAnswer, ForReviewer, WeekData } from "../../src/screens/data";

// "refused": Ledger Desk answered no, and the words are its reason. Without it, no answer came.
export type Failed = { ok: false; words: string; refused?: true };
export interface Result {
	question: string;
	status: "recorded" | "refused" | "unknown";
	reason?: string | undefined;
	// Kept once this week's checks were over, so no check will read it.
	late?: boolean | undefined;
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
// A moment, in the person's own time.
function when(moment: string): string {
	const at = new Date(moment);
	return Number.isNaN(at.getTime()) ? moment : `${at.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}, ${at.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
}
const given = ({ words, notSure }: DraftAnswer) => notSure === true || (words ?? "").trim() !== "";
const sameAnswer = (one: DraftAnswer, other: DraftAnswer) => one.notSure === other.notSure && (one.words ?? "").trim() === (other.words ?? "").trim();

interface Subject {
	key: string;
	about: Question;
	questions: Question[];
	// Which one it is, when another payment or receipt of the week looks exactly the same.
	which: string;
}

// The questions about one payment or one receipt stand together, in the order they were asked. What each
// is about comes from its own ID (src/week/check.ts), so two that look the same stay two.
function bySubject(questions: readonly Question[]): Subject[] {
	const looks = ({ id, payment, receiptFile }: Question) => (payment === undefined && receiptFile === undefined ? id : JSON.stringify([payment, receiptFile]));
	const subjects = new Map<string, Subject>();
	for (const question of questions) {
		const key = /^(?:field|paper|duplicate):([^:]+):/.exec(question.id)?.[1] ?? looks(question);
		const subject = subjects.get(key);
		if (subject === undefined) subjects.set(key, { key, about: question, questions: [question], which: "" });
		else subject.questions.push(question);
	}
	const alike = new Map<string, Subject[]>();
	for (const subject of subjects.values()) alike.set(looks(subject.about), [...(alike.get(looks(subject.about)) ?? []), subject]);
	for (const same of alike.values()) if (same.length > 1) same.forEach((subject, at) => void (subject.which = `${at + 1} of ${same.length} that look the same`));
	// The server marks them from the whole week, so its mark stays once the other one is answered.
	for (const subject of subjects.values()) subject.which = subject.about.alike ?? subject.which;
	return [...subjects.values()];
}

// What a question is about when its payment or receipt can't be shown: to a viewer, or just now.
const unnamed = (id: string) => (id.startsWith("field:") ? "A payment" : /^(paper|duplicate):/.test(id) ? "A receipt" : "This week");

const PAYMENTS_MISSING = {
	"not-in": "This week's payments show once its bank export is in.",
	unavailable: "This week's payments can't be shown right now. Try again in a moment.",
	"not-for-this-role": "Your role sees the questions, not the payments behind them.",
} as const;

// Never called "not kept": it may be with the week's records already.
const notConfirmed = (many: number) => (many === 0 ? [] : [`${count(many, "answer")} not confirmed yet: send ${many === 1 ? "it" : "them"} again.`]);

// An answer or a draft that was refused, or words that were never sent (without a "why"), in case the question
// isn't listed any more when the week is read again.
interface Refused {
	question: string;
	about: string;
	asks: string;
	answer: DraftAnswer;
	why?: string | undefined;
}

// On our reviewer's page the screen is one part of a page with a heading of its own.
export function WeekScreen({ data, actions, heading: Heading = "h1", review }: { data: WeekData; actions: ScreenActions; heading?: "h1" | "h2"; review?: ForReviewer | undefined }) {
	const [typed, setTyped] = useState<Record<string, DraftAnswer>>({});
	const [sent, setSent] = useState<ReadonlySet<string>>(new Set());
	const [problems, setProblems] = useState<Record<string, string>>({});
	const [refused, setRefused] = useState<Refused[]>([]);
	// What to say under a box whose draft wasn't kept, and the answers sent that may or may not be recorded.
	const [unkept, setUnkept] = useState<Readonly<Record<string, string>>>({});
	const [unconfirmed, setUnconfirmed] = useState<readonly DraftAnswer[]>([]);
	const [open, setOpen] = useState(data.open);
	const [note, setNote] = useState("");
	// How the last Send went, shown again right under the count, where the keyboard goes on.
	const [outcome, setOutcome] = useState("");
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
	const shown = useRef(data);
	// Set by a Send until the week is read again, which may take away what the keyboard stands on.
	const follow = useRef(false);

	useEffect(() => setOpen(data.open), [data]);
	// Once the week is read again without a question, its answer is there, and nothing asks to send it again.
	useEffect(() => {
		const left = unconfirmed.filter(({ question }) => data.questions.some(({ id }) => id === question));
		const settled = unconfirmed.length - left.length;
		if (settled === 0) return;
		setUnconfirmed(left);
		if (left.length === 0) press.current = undefined;
		// While some questions aren't listed, it can only say what it sees.
		const [wasnt, theirs] = settled === 1 ? ["wasn't", "its question"] : ["weren't", "their questions"];
		const now = data.open === data.questions.length ? `: ${theirs} ${settled === 1 ? "has" : "have"} an answer now.` : `, and ${theirs} ${settled === 1 ? "isn't" : "aren't"} listed any more, as happens once a question has an answer.`;
		tell([`${count(settled, "answer")} ${wasnt} confirmed at first${now}`, ...notConfirmed(left.length)].join(" "));
	}, [data, unconfirmed]);
	// Words typed here and never sent stay in sight when the week read again takes their question away: it was
	// answered elsewhere, or a check settled it. A draft begun elsewhere isn't said again: in an old chat it may
	// be long sent.
	useEffect(() => {
		const before = shown.current;
		shown.current = data;
		const unsent = before.questions.flatMap(({ id }) => {
			const answer = typed[id];
			const wentOrStays = sent.has(id) || unconfirmed.some(({ question }) => question === id) || data.questions.some((one) => one.id === id);
			return answer === undefined || !given(answer) || wentOrStays ? [] : refusal(answer, undefined, before);
		});
		if (unsent.length > 0) setRefused((all) => [...all, ...unsent.filter(({ question }) => !all.some((one) => one.question === question))]);
	}, [data]);
	useEffect(() => {
		const waiting = timers.current;
		return () => waiting.forEach(clearTimeout);
	}, []);
	// After a Send, the keyboard goes on from the first answer that wasn't kept, or from the count: what it
	// stood on may be gone. Only while the person is in this screen: never out of the chat.
	useEffect(() => {
		if (arrived > 0 && document.hasFocus()) (top.current?.querySelector<HTMLElement>("[aria-invalid=true]") ?? top.current?.querySelector<HTMLElement>(".ld-count"))?.focus();
	}, [arrived]);
	// The week read again may take that box away too.
	useEffect(() => {
		if (follow.current && document.hasFocus() && document.activeElement === document.body) top.current?.querySelector<HTMLElement>(".ld-count")?.focus();
		follow.current = false;
	}, [data]);

	const begun = useMemo(() => Object.fromEntries(data.draft.map((one) => [one.question, one])), [data]);
	const answerOf = (question: string): DraftAnswer => typed[question] ?? begun[question] ?? { question };
	const waiting = data.questions.filter(({ id }) => !sent.has(id));
	const ready = data.canAnswer ? waiting.map(({ id }) => answerOf(id)).filter(given) : [];

	function tell(how: string) {
		setNote(how);
		setOutcome(how);
	}
	function refusal(answer: DraftAnswer, why: string | undefined, { questions } = data): Refused[] {
		const asked = questions.find(({ id }) => id === answer.question);
		return asked === undefined ? [] : [{ question: asked.id, about: asked.payment?.bankWords ?? asked.receiptFile ?? unnamed(asked.id), asks: asked.asks, answer, why }];
	}

	function save(draft: DraftAnswer) {
		clearTimeout(timers.current.get(draft.question));
		timers.current.delete(draft.question);
		// One at a time, so an older save never lands on a newer one.
		saving.current = saving.current.then(async () => {
			const kept = await actions.save(draft).catch((): Failed => ({ ok: false, words: "Your draft couldn't be kept. Send it before you close this." }));
			const why = kept.ok ? undefined : kept.refused ? `Not sent yet. ${kept.words}` : "Not sent yet, and the draft couldn't be kept: send it before you close this.";
			setUnkept(({ [draft.question]: _gone, ...rest }) => (why === undefined ? rest : { ...rest, [draft.question]: why }));
			setRefused((all) => [...all.filter(({ question }) => question !== draft.question), ...(kept.ok || !kept.refused || !given(draft) ? [] : refusal(draft, kept.words))]);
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
		setOutcome("");
		timers.current.forEach(clearTimeout);
		timers.current.clear();
		await saving.current;
		const done = await actions.send(press.current, answers).catch(() => undefined);
		busy.current = false;
		follow.current = true;
		setSending(false);
		// One sent before, and emptied since, stays unconfirmed.
		const unsettled = (now: readonly DraftAnswer[]) => setUnconfirmed((all) => [...all.filter(({ question }) => !answers.some((one) => one.question === question)), ...now]);
		if (done === undefined) {
			// The answers may be recorded, and only the reply lost.
			unsettled(answers);
			return setNote("Ledger Desk didn't answer, so we can't tell yet whether your answers arrived. Press Send again: nothing is recorded twice.");
		}
		if (!done.ok) return setNote(done.words);
		const kept = done.results.filter(({ status }) => status === "recorded").map(({ question }) => question);
		const unknown = answers.filter(({ question }) => done.results.some((one) => one.question === question && one.status === "unknown"));
		if (unknown.length === 0) press.current = undefined;
		unsettled(unknown);
		setSent((all) => new Set([...all, ...kept]));
		const whyNot = ({ reason }: Result) => reason ?? "This answer wasn't kept.";
		setProblems(Object.fromEntries(done.results.filter(({ status }) => status !== "recorded").map((result) => [result.question, whyNot(result)])));
		setRefused(
			done.results.flatMap((result) => {
				const answer = answers.find(({ question }) => question === result.question);
				return result.status !== "refused" || answer === undefined ? [] : refusal(answer, whyNot(result));
			}),
		);
		setOpen((before) => done.open ?? Math.max(0, before - kept.length));
		setArrived((times) => times + 1);
		const missed = answers.length - kept.length - unknown.length;
		const late = done.results.filter((result) => result.status === "recorded" && result.late).length;
		const them = late === 1 ? "it" : "them";
		const unread = late === kept.length ? `${late === 1 ? "It is" : "They are"} kept with the week's records, but this week's checks are over, so no check will read ${them}.` : `${late} of them came after this week's checks, so no check will read ${them}.`;
		const how = [
			...(kept.length > 0 ? [`${count(kept.length, "answer")} sent.`] : unknown.length === 0 ? ["No answer was kept."] : []),
			...(late > 0 ? [unread] : []),
			...(missed > 0 ? [`${count(missed, "answer")} not kept: the reason is given with each question.`] : []),
			...notConfirmed(unknown.length),
		];
		tell(how.join(" "));
	}

	const unlisted = open - waiting.length;
	// Begun before this screen was opened, here or in another app, and neither touched nor sent since.
	const resumed = data.canAnswer ? data.draft.filter(({ question }) => typed[question] === undefined && !unconfirmed.some((one) => one.question === question) && waiting.some(({ id }) => id === question)).length : 0;
	// Right after a Send, and until the week is read again, what was said of the questions before is old.
	const current = (open === 0) === (data.open === 0);
	const answered = data.questions.filter(({ id }) => review?.answers[id] !== undefined).length;
	const gone = refused.filter(({ question }) => !waiting.some(({ id }) => id === question));
	// A question with an answer isn't settled yet, so only our reviewer's page, which counts those too, says "open".
	const waits = data.canAnswer ? (open === 1 ? "needs your answer" : "need your answer") : review !== undefined ? "still open" : open === 1 ? "has no answer yet" : "have no answer yet";
	return (
		<div className="ld" ref={top}>
			<header className="ld-head">
				<Heading className="ld-title">
					Week {data.week} <span className="ld-dates">{day(data.from)} to {day(data.to)}</span>
				</Heading>
				{current && <p className="ld-stands">{data.stands}</p>}
				<p className="ld-count" tabIndex={-1}>{open > 0 ? `${count(open, "question")} ${waits}` : (data.answered ?? 0) > 0 ? "No question waits for an answer." : "No questions are open."}</p>
				{outcome !== "" && waiting.length > 0 && (
					<p className="ld-note" aria-hidden="true">
						{outcome}
					</p>
				)}
				{gone.map(({ question, about, asks, answer, why }) => (
					<p key={question} className="ld-problem">
						<bdi>{about}</bdi>: {asks} {answer.notSure ? "You said you're not sure." : <>You wrote: “<bdi>{answer.words}</bdi>”.</>} {why ?? `This question isn't ${data.open === data.questions.length ? "open" : "listed"} any more, so nothing was sent from here.`}
					</p>
				))}
				{current && (open === 0 || review === undefined) && (
					<p className="ld-quiet">
						{data.next}
						{data.answerBy !== undefined && ` ${Date.parse(data.answerBy) > Date.now() ? "The wait ends on" : "That wait ended on"} ${when(data.answerBy)}.`}
					</p>
				)}
				{resumed > 0 && <p className="ld-quiet">{resumed === 1 ? "1 answer was begun earlier and isn't sent yet: read it before you send." : `${resumed} answers were begun earlier and aren't sent yet: read them before you send.`}</p>}
				{open > 0 && review !== undefined && (
					<p className="ld-quiet">{answered === 0 ? "The builder answered none of them." : `The builder answered ${answered === open ? (open === 1 ? "it" : "all of them") : `${answered} of them`}. An answer fills nothing in by itself, so its question stays open.`}</p>
				)}
			</header>

			{waiting.length > 0 && (
				<div className="ld-asks">
					{bySubject(waiting).map((subject) => (
						<Ask key={subject.key} subject={subject} canAnswer={data.canAnswer} answerOf={answerOf} change={change} unsure={unsure} save={save} problems={problems} unkept={unkept} unconfirmed={unconfirmed} busy={sending} pending={timers.current} answers={review?.answers} />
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

			<Payments data={data} more={review?.payments} />
			{review !== undefined && <Papers papers={review.papers} />}
			{review !== undefined && review.messages.length > 0 && (
				<details className="ld-payments">
					<summary>{count(review.messages.length, "message")} from the builder</summary>
					<ul>
						{review.messages.map((text, at) => (
							<li key={at}>
								<bdi className="ld-words ld-said">{text}</bdi>
							</li>
						))}
					</ul>
				</details>
			)}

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
	subject: Subject;
	canAnswer: boolean;
	answerOf(question: string): DraftAnswer;
	change(draft: DraftAnswer, now: boolean): void;
	unsure(question: string, ticked: boolean): void;
	save(draft: DraftAnswer): void;
	problems: Readonly<Record<string, string>>;
	unkept: Readonly<Record<string, string>>;
	unconfirmed: readonly DraftAnswer[];
	busy: boolean;
	pending: ReadonlyMap<string, unknown>;
	// On our reviewer's page: what the builder answered.
	answers: ForReviewer["answers"] | undefined;
}

function Ask({ subject: { about, questions, which }, canAnswer, answerOf, change, unsure, save, problems, unkept, unconfirmed, busy, pending, answers }: AskProps) {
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
					<bdi className="ld-words">{receiptFile ?? unnamed(about.id)}</bdi>
				)}
				{which !== "" && <span className="ld-quiet"> {which}</span>}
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
				const said = answers?.[question.id];
				const full = (answer.words ?? "").length >= MOST_CHARACTERS;
				// Sent, with no reply yet: these words, or others that were changed or taken out since.
				const before = unconfirmed.find((one) => one.question === question.id);
				const asSent = before !== undefined && sameAnswer(before, answer);
				const lost = asSent ? undefined : unkept[question.id];
				const described = [`${at}-why`, ...(problem === undefined ? [] : [`${at}-problem`]), ...(full ? [`${at}-full`] : []), ...(before === undefined || asSent ? [] : [`${at}-before`]), ...(given(answer) ? [`${at}-unsent`] : [])];
				return (
					<div key={question.id} className="ld-question">
						<label htmlFor={canAnswer ? at : undefined} id={`${at}-asks`} className="ld-asked">
							{question.asks}
						</label>
						<p id={`${at}-why`} className="ld-quiet">
							Why we ask: {question.reason}
						</p>
						{said !== undefined && <p>{said.notSure ? "The builder said they're not sure." : <>The builder answered: “<bdi>{said.words}</bdi>”</>}</p>}
						{canAnswer && (
							<>
								<textarea
									id={at}
									rows={2}
									dir="auto"
									maxLength={MOST_CHARACTERS}
									value={answer.words ?? ""}
									disabled={busy}
									aria-describedby={described.join(" ")}
									aria-invalid={problem !== undefined}
									onChange={(event) => change({ question: question.id, words: event.target.value }, false)}
									onBlur={() => pending.has(question.id) && save(answer)}
								/>
								{full && (
									<p id={`${at}-full`} className="ld-quiet">
										An answer holds {MOST_CHARACTERS} characters at most: anything after that is left out.
									</p>
								)}
								{before !== undefined && !asSent && (
									<p id={`${at}-before`} className="ld-quiet">
										{before.notSure ? "“I'm not sure”" : <>“<bdi>{before.words}</bdi>”</>} was sent and isn't confirmed yet. If it arrived, it is the answer that is kept.
									</p>
								)}
								<div className="ld-under">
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
									{given(answer) && (
										<p id={`${at}-unsent`} className={lost === undefined ? "ld-quiet" : "ld-problem"}>
											{asSent ? "Sent, but not confirmed yet: send it again." : (lost ?? "Not sent yet.")}
										</p>
									)}
								</div>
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

function Payments({ data, more }: { data: WeekData; more: ForReviewer["payments"] }) {
	const { payments, paymentsLeftOut, paymentsAre } = data;
	if (paymentsAre !== "listed") return <p className="ld-quiet">{PAYMENTS_MISSING[paymentsAre]}</p>;
	if (payments.length + paymentsLeftOut === 0) return null;
	// Checked, as on the spreadsheet: everything about it is known.
	const checked = payments.filter(({ id }) => more?.[id]?.missing.length === 0).length;
	return (
		<details className="ld-payments">
			<summary>
				The week's {count(payments.length + paymentsLeftOut, "payment")}
				{more !== undefined && `: ${checked} checked, ${payments.length - checked} waiting`}
			</summary>
			<ul>
				{payments.map((payment) => (
					<li key={payment.id}>
						<span className="ld-when">{day(payment.date)}</span>
						<bdi className="ld-words">{payment.bankWords}</bdi>
						<span className="ld-money">{money(payment)}</span>
						<About one={more?.[payment.id]} />
					</li>
				))}
			</ul>
			{paymentsLeftOut > 0 && <p className="ld-quiet">{count(paymentsLeftOut, "more payment")} not listed here.</p>}
		</details>
	);
}

// What is known about one payment, and what that rests on, on our reviewer's page.
function About({ one }: { one: NonNullable<ForReviewer["payments"]>[string] | undefined }) {
	if (one === undefined) return null;
	return (
		<div className="ld-more">
			{one.filled.map(({ field, value, restsOn }) => (
				<p key={field}>
					{field}: <bdi>{value}</bdi>. From <bdi>{restsOn}</bdi>.
				</p>
			))}
			{one.missing.length > 0 && <p>Not known yet: {one.missing.join(", ")}.</p>}
			{one.twin && <p className="ld-problem">Another payment this week looks exactly the same.</p>}
		</div>
	);
}

// The builder's papers as they were read, on our reviewer's page. No step links one to a payment yet.
function Papers({ papers }: { papers: ForReviewer["papers"] }) {
	if (papers === undefined) return <p className="ld-quiet">The builder's papers can't be shown right now. Try again in a moment.</p>;
	if (papers.length === 0) return <p className="ld-quiet">The builder sent no receipts or bills.</p>;
	return (
		<details className="ld-payments">
			<summary>{count(papers.length, "paper")} from the builder, not matched to payments yet</summary>
			<ul>
				{papers.map(({ fileName, read, unsure, notRead }, at) => (
					<li key={at}>
						<bdi className="ld-words">{fileName}</bdi>
						<div className="ld-more">
							{notRead && <p>Not read yet.</p>}
							{read.map(({ part, words }) => (
								<p key={part}>
									{part}: <bdi>{words}</bdi>
								</p>
							))}
							{unsure.length > 0 && <p>Not clear on the paper: {unsure.join(", ")}.</p>}
						</div>
					</li>
				))}
			</ul>
		</details>
	);
}
