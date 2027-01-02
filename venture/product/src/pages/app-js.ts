// The builder's page's script, served at /app/app.js (spec.md, section 13.6). My co-founder's draft of
// 28 December 2026. Plain JavaScript for the browser, kept here as text, so it holds no backtick and no
// dollar-brace.
export const APP_JS = String.raw`// The builder's page at /app (spec.md, section 13.6).
// - The builder signs in with a code, picks their company if they have several, and opens a week.
// - Ledger Desk's questions for the week are pink blanks in the conversation. The builder answers one,
//   says they're not sure, sends a message, or attaches a receipt photo. Nothing here runs a model:
//   Ledger Desk's reply is fixed words and the questions still to answer.
// - Once our reviewer approved the week and it went back, the builder downloads the spreadsheet.
// - Ledger Desk checks who may do what again on every request: this page only hides what a role
//   can't do.
// - Each message gets its own ID here, so a message sent again after a lost connection is kept once.
// - A page belongs to the person, company and week it opened: an answer that comes back late never
//   lands in another week, and a page left open on one company sends nothing into another.
// - The address names the week's company, in a link from Claude or ChatGPT and once a week is open here,
//   only to compare it with the one that is open: the address never picks a company, the person does.
// - Words typed for one question never become the answer to another: they wait with their own.
// - The conversation on this page is this visit's. What was sent is kept with the week's records.
import { add, call, download, card, el, newId, openedAs, problem, say, show, signInForm, signOut, when, wordFor } from "/app/common.js";

const main = document.getElementById("main");
const who = document.getElementById("who");

const WEEK_FORM = /^[0-9]{4}-W[0-9]{2}$/;
const FILE_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp", "application/pdf"];
const MOST_FILE_BYTES = 5 * 1024 * 1024;
const MOST_EXPORT_CHARACTERS = 1000000;
const MOST_MESSAGE = 4000;
const MOST_ANSWER = 500;
// How a week's check may end (src/process/ids.ts), and the two states in which it is under way.
const ENDED = ["sent-back", "rejected", "review-expired", "blocked", "changed", "stopped", "over-budget", "outcome-unknown", "failed"];
const UNDER_WAY = ["starting", "started"];
const HOW_TO_WRITE_A_WEEK = "Write the week like 2026-W51.";

const ROLE_WORDS = { builder: "Builder", viewer: "Viewer", reviewer: "Reviewer", founder: "Founder" };
const ROLE_OFFERS = { builder: "Builder: sends and answers", viewer: "Viewer: only reads", reviewer: "Reviewer: approves weeks" };
const FIELD_ASKS = { what_for: "What was this payment for?", site: "Which site was it for?", category: "Which category does it go in?" };
const APPROVAL_WORDS = { waiting: "waits for your decision", approved: "approved", rejected: "rejected", expired: "expired", used: "decided" };

let me = null;
let companyName = "";
let picks = 0;
let desk = null;
// Which view was opened last: an answer for an older one is dropped.
let view = 0;
// Whether a week was opened in this visit: the address is then this page's own, no longer a link's.
let opened = false;

start();

async function start() {
  const mine = ++view;
  desk = null;
  openedAs(null);
  show(main, el("p", { class: "quiet" }, "Opening your page…"));
  const asked = await call("GET", "/api/v1/me");
  if (mine !== view) return;
  if (asked.ok && asked.data) {
    me = asked.data;
    openedAs(me.page);
    picks = 0;
    companyName = await nameOf(me.company);
    if (mine !== view) return;
    showWho();
    if (fromInvitation()) return places("week");
    return openAddressed();
  }
  me = null;
  showWho();
  if (asked.status === 401) return show(main, signInForm("Sign in to open your weekly records.", start));
  if (asked.status === 409) return places("auto");
  if (asked.status === 403) return places("show");
  show(main, problem(asked.words || "Ledger Desk couldn't open your page.", start));
}

// Whether the page was opened from an invitation's email. Asked once: the address then forgets it.
function fromInvitation() {
  if (!new URLSearchParams(location.search).has("invitation")) return false;
  history.replaceState(null, "", location.pathname + location.hash);
  return true;
}

async function nameOf(company) {
  const listed = await call("GET", "/api/auth/organization/list");
  const found = listed.ok && Array.isArray(listed.data) ? listed.data.find((one) => one && one.id === company) : undefined;
  return found && typeof found.name === "string" && found.name !== "" ? found.name : company;
}

function showWho() {
  who.replaceChildren();
  if (!me) return;
  add(who, [
    el("span", { class: "bar__company" }, companyName),
    el("span", { class: "tag" }, wordFor(ROLE_WORDS, me.role, String(me.role))),
    el("span", {}, me.email),
    el("button", { class: "btn btn--bare", type: "button", onclick: () => unlessSending(() => places("show")) }, "Companies and invitations"),
    el("button", { class: "btn btn--bare", type: "button", onclick: () => unlessSending(leave) }, "Sign out"),
  ]);
}

// Leaving the week waits until what was sent has its answer, so nobody is left not knowing.
function unlessSending(go) {
  if (desk && desk.sending) return say(desk.barNote, "Wait a moment: what you sent is still on its way.", true);
  return go();
}

async function leave() {
  await signOut();
  start();
}

// ------------------------------------------------------------------ companies and invitations

// The person's companies and the invitations still waiting for them.
// - "auto", after signing in: one company and no invitation, and that company opens by itself;
// - "week", from an invitation's email: when none waits any more, the week opens;
// - "show": whatever there is.
async function places(how) {
  const mine = ++view;
  desk = null;
  show(main, el("p", { class: "quiet" }, "Looking for your companies…"));
  const answers = await Promise.all([call("GET", "/api/auth/organization/list"), call("GET", "/api/auth/organization/list-user-invitations")]);
  if (mine !== view) return;
  if (answers.some((one) => one.status === 401)) return start();
  const failed = answers.find((one) => !one.ok || !Array.isArray(one.data));
  // A list that couldn't be read is never shown as an empty one.
  if (failed) return show(main, problem(failed.words || "Your companies couldn't be read.", start));
  const companies = answers[0].data.filter((one) => one && typeof one.id === "string");
  const waiting = answers[1].data.filter((one) => one && one.status === "pending" && typeof one.id === "string" && !(new Date(one.expiresAt).getTime() <= Date.now()));
  if (waiting.length === 0 && how === "week" && me) {
    return openAddressed("No invitation is waiting for " + me.email + ". If you accepted it before, its company is under “Companies and invitations”. If it came to another address, sign out and sign in with that one.");
  }
  if (waiting.length === 0 && how === "auto" && companies.length === 1) return choose(companies[0].id);
  if (waiting.length === 0 && companies.length === 0) {
    return show(
      main,
      card(
        "Ask for an invitation",
        "You're signed in, but no invitation is waiting for you. Ledger Desk is by invitation only, and an invitation works for 48 hours: ask the builder you work with to invite this address.",
        el("div", { class: "btn-row" }, el("button", { class: "btn", type: "button", onclick: leave }, "Sign out")),
      ),
    );
  }
  show(
    main,
    waiting.length === 0 ? null : card(waiting.length === 1 ? "You have an invitation" : "You have invitations", "", el("ul", { class: "stack" }, waiting.map(invitationRow))),
    companies.length === 0
      ? null
      : card(
          "Your companies",
          "Pick the one whose weeks you want to open.",
          el("ul", { class: "stack" }, companies.map((one) => el("li", {}, el("button", { class: "btn btn--wide", type: "button", onclick: () => choose(one.id) }, String(one.name || one.id))))),
        ),
  );
}

async function choose(company) {
  const mine = ++view;
  picks += 1;
  if (picks > 3) return show(main, problem("That company couldn't be opened.", () => location.reload()));
  const picked = await call("POST", "/api/auth/organization/set-active", { organizationId: company });
  if (mine !== view) return;
  if (!picked.ok) return show(main, problem(picked.words || "That company couldn't be opened.", start));
  leaveCompany();
  start();
}

// A company picked here is picked on purpose, so the address this page wrote doesn't hold them to the last
// one. The company a link was made for stays in it, and is compared with the one they picked.
function leaveCompany() {
  const link = linkInAddress();
  if (opened && link) history.replaceState(null, "", "#week=" + link.week);
}

function invitationRow(invitation) {
  const note = el("p", { class: "note", role: "status" });
  const accept = el(
    "button",
    {
      class: "btn btn--main",
      type: "button",
      onclick: async () => {
        accept.disabled = true;
        const done = await call("POST", "/api/auth/organization/accept-invitation", { invitationId: invitation.id });
        if (done.ok) {
          fromInvitation();
          leaveCompany();
          return start();
        }
        accept.disabled = false;
        say(note, done.words || "The invitation couldn't be accepted.", true);
      },
    },
    "Accept",
  );
  const refuse = el(
    "button",
    {
      class: "btn",
      type: "button",
      onclick: async () => {
        refuse.disabled = true;
        const done = await call("POST", "/api/auth/organization/reject-invitation", { invitationId: invitation.id });
        if (done.ok) return places("show");
        refuse.disabled = false;
        say(note, done.words || "The invitation couldn't be refused.", true);
      },
    },
    "Refuse",
  );
  return el(
    "li",
    { class: "invite" },
    el("p", {}, el("strong", {}, String(invitation.organizationName || invitation.organizationId)), " invited you as ", el("span", { class: "tag" }, wordFor(ROLE_WORDS, invitation.role, String(invitation.role))), "."),
    el("p", { class: "quiet" }, "The invitation works until " + when(invitation.expiresAt) + "."),
    el("div", { class: "btn-row" }, accept, refuse),
    note,
  );
}

// ------------------------------------------------------------------ the week

function lastWeek() {
  return isoWeek(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000));
}

function isoWeek(date) {
  const day = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const weekday = day.getUTCDay() || 7;
  day.setUTCDate(day.getUTCDate() + 4 - weekday);
  const first = new Date(Date.UTC(day.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((day.getTime() - first.getTime()) / 86400000 + 1) / 7);
  return day.getUTCFullYear() + "-W" + String(week).padStart(2, "0");
}

// The week an address names, and the company its link was made for, when it says.
function linkInAddress() {
  const named = new URLSearchParams(location.hash.slice(1));
  const week = named.get("week") || "";
  return WEEK_FORM.test(week) ? { week: week, company: named.get("company") || "" } : null;
}

// Opens the week the address names, or last week. A link made for another company asks first: the same
// week of this one would look right and be the wrong company's.
function openAddressed(note) {
  const link = linkInAddress();
  if (link && link.company !== "" && link.company !== me.company) return otherCompany(link);
  return openWeek(link ? link.week : lastWeek(), note);
}

async function otherCompany(link) {
  const mine = ++view;
  const listed = await call("GET", "/api/auth/organization/list");
  if (mine !== view) return;
  if (listed.status === 401) return start();
  if (!listed.ok || !Array.isArray(listed.data)) return show(main, problem(listed.words || "Your companies couldn't be read.", start));
  const found = listed.data.find((one) => one && one.id === link.company);
  const name = found ? String(found.name || found.id) : "";
  show(
    main,
    card(
      found ? "This link is for another of your companies" : "This link is for another company",
      (found ? "It opens week " + link.week + " of " + name + "." : "You aren't a member of the company it was made for, or not any more.") + " You have " + companyName + " open.",
      el(
        "div",
        { class: "btn-row" },
        found ? el("button", { class: "btn btn--main", type: "button", onclick: () => choose(link.company) }, "Open " + name) : null,
        el("button", { class: "btn", type: "button", onclick: () => openWeek(link.week) }, "Stay in " + companyName),
      ),
    ),
  );
}

async function openWeek(week, note) {
  const mine = ++view;
  const chosen = WEEK_FORM.test(week) ? week : lastWeek();
  // Its company too: opened again after another one was picked elsewhere, this address asks first.
  history.replaceState(null, "", "#week=" + chosen + "&company=" + encodeURIComponent(me.company));
  opened = true;
  show(main, el("p", { class: "quiet" }, "Opening week " + chosen + "…"));
  const asked = await call("GET", "/api/v1/weeks/" + chosen);
  if (mine !== view) return;
  if (asked.status === 401) return start();
  if (asked.status === 404) return show(main, problem("Ledger Desk knows no week " + chosen + ". Pick a week like 2026-W51.", () => openWeek(lastWeek())));
  // Their company or role changed since the page was opened, so it starts over: the same request would only
  // be refused again.
  if (asked.status === 403 || asked.status === 409) return show(main, problem(asked.words || "That week couldn't be opened.", start));
  if (!asked.ok || !asked.data) return show(main, problem(asked.words || "That week couldn't be opened.", () => openWeek(chosen)));
  // wordsFor: the question the words in the box were typed for. aside: words that wait with their question.
  // readings: how many times the week was asked for. shown: which of them the page shows, where a message's
  // reply counts as one. read: the last one that brought the whole week.
  desk = { week: chosen, process: asked.data.process || null, questions: listOf(asked.data.questions), barNote: null, answering: null, wordsFor: null, aside: new Map(), photo: null, sending: false, askNodes: new Map(), readings: 0, shown: 0, read: 0 };
  renderDesk();
  if (note) say(desk.barNote, note);
}

const underWay = () => Boolean(desk.process && UNDER_WAY.indexOf(desk.process.state) !== -1);
// Once our reviewer said no, or their time ran out, the check is over: its own state follows a little later.
const reviewedOut = () => underWay() && (desk.process.review === "rejected" || desk.process.review === "expired");
const ended = () => Boolean(desk.process && (ENDED.indexOf(desk.process.state) !== -1 || reviewedOut()));
// Our reviewer is asked after the last check, so no more questions come then.
const withReviewer = () => Boolean(underWay() && (desk.process.review === "waiting" || desk.process.review === "approved"));

function listOf(questions) {
  return Array.isArray(questions) ? questions.filter((one) => one && typeof one.id === "string") : [];
}

// The week again, after the builder sent something or pressed "Look again": the conversation stays, the
// rest is read again. What Ledger Desk has just confirmed holds even if the week can't be read now.
async function refreshWeek(said, confirmed) {
  const at = desk;
  const mine = ++at.readings;
  const asked = await call("GET", "/api/v1/weeks/" + at.week);
  if (desk !== at) return;
  const read = Boolean(asked.ok && asked.data);
  // What the page shows came after this reading began, such as an answer just kept: it is read once more.
  if (read && mine < at.shown) return refreshWeek(said, confirmed);
  // A newer reading was shown since, so nothing is out of date though this one failed.
  if (!read && mine < at.read) {
    if (said) desk.thread.insertBefore(ledgerTurn(typeof said === "function" ? said() : said), desk.asks);
    return;
  }
  const words = stateWords();
  const known = new Set(desk.questions.map((question) => question.id));
  if (read) {
    at.shown = at.read = mine;
    desk.process = asked.data.process || null;
    desk.questions = listOf(asked.data.questions);
  } else if (confirmed) desk.process = Object.assign({ state: "waiting", run: null, exportIn: false, sentEverything: false }, desk.process, confirmed);
  const more = desk.questions.some((question) => !known.has(question.id));
  const same = !more && desk.questions.length === known.size && stateWords() === words;
  desk.stateLine.textContent = stateWords();
  renderWeekPanels();
  if (said) desk.thread.insertBefore(ledgerTurn(typeof said === "function" ? said() : said), desk.asks);
  if (more) desk.thread.insertBefore(ledgerTurn(openingWords()), desk.asks);
  renderAsks();
  renderAttach();
  if (read) return say(desk.barNote, said || !same ? "" : "Nothing new yet.");
  // Signed out, or their company or role changed: the same request would only be refused again.
  const over = [401, 403, 409].indexOf(asked.status) !== -1;
  desk.barNote.classList.add("note--bad");
  desk.barNote.replaceChildren("The week couldn't be read again, so this page may be out of date. " + asked.words + " ", el("button", { class: "btn btn--bare", type: "button", onclick: () => (over ? unlessSending(start) : lookAgain()) }, asked.status === 401 ? "Sign in" : over ? "Start again" : "Look again"));
}

function lookAgain() {
  unlessSending(() => {
    say(desk.barNote, "Looking…");
    refreshWeek();
  });
}

function renderDesk() {
  const builder = me.role === "builder";
  desk.thread = el("ol", { class: "thread", "aria-live": "polite", "aria-label": "Conversation about week " + desk.week });
  // The questions are read when a person gets to them, not all again after each answer.
  desk.asks = el("li", { class: "msg msg--asks", "aria-live": "off" });
  desk.stateLine = el("p", { class: "state", tabindex: "-1" }, stateWords());
  desk.weekPanels = weekPanels();
  // Not read again with the week: someone may be typing an address in it.
  const people = me.role === "builder" || me.role === "founder" ? peoplePanel() : null;
  desk.side = el("aside", { class: "desk__side", "aria-label": "This week" }, desk.weekPanels, people);
  add(desk.thread, [ledgerTurn(openingWords(), builder ? "What you send here is kept with the week's records. This page shows this visit's messages only." : null), desk.asks]);
  desk.composer = null;
  const column = el("div", { class: "desk__main" }, weekBar(), desk.stateLine, desk.thread, builder ? composer() : el("p", { class: "state quiet" }, readOnlyWords()));
  renderAsks();
  show(main, el("div", { class: "desk" }, column, desk.side));
}

function weekBar() {
  const input = el("input", { class: "input", id: "week", type: "week", name: "week", required: true, pattern: "[0-9]{4}-W[0-9]{2}", placeholder: "2026-W51" });
  input.value = desk.week;
  desk.barNote = el("p", { class: "note", role: "status" });
  return el(
    "form",
    {
      class: "weekbar",
      novalidate: true,
      onsubmit: (event) => {
        event.preventDefault();
        const week = input.value.trim().toUpperCase();
        if (WEEK_FORM.test(week)) return unlessSending(() => openWeek(week));
        say(desk.barNote, HOW_TO_WRITE_A_WEEK, true);
        input.focus();
      },
    },
    el("h1", { class: "weekbar__title" }, "Week ", el("span", { class: "data" }, desk.week)),
    el("div", { class: "weekbar__open" }, el("div", { class: "field" }, el("label", { class: "field__label", for: "week" }, "Open another week"), input), el("button", { class: "btn", type: "submit" }, "Open")),
    desk.barNote,
  );
}

const NOT_APPROVED = "Our reviewer didn't approve this week, so nothing went back.";
const NOT_IN_TIME = "The week wasn't approved and sent back within 24 hours, so nothing went back. A person must look at the week.";

function stateWords() {
  const process = desk.process;
  if (!process) return "Nothing has come in for this week yet.";
  switch (process.state) {
    case "waiting":
      if (!process.exportIn) return "Waiting for the week's bank export.";
      if (!process.sentEverything) return "The bank export is in. Send your receipts and answers, then press “I've sent everything”.";
      return "Everything is in. The week's check hasn't started yet.";
    case "starting":
      // Recorded, and not made yet: a moment, or until the next hourly check.
      return "The week's check is about to start.";
    case "started":
      if (process.review === "waiting") return "Checked. Our reviewer is looking at this week now. Nothing goes back to you before they approve it.";
      if (process.review === "approved") return "Our reviewer approved this week. It hasn't gone back to you yet.";
      if (process.review === "rejected") return NOT_APPROVED;
      if (process.review === "expired") return NOT_IN_TIME;
      if (process.answerBy && Date.parse(process.answerBy) > Date.now() && desk.questions.length > 0) return "Ledger Desk waits for " + (me.role === "builder" ? "your" : "the builder's") + " answers until " + when(process.answerBy) + ". Then it checks the week with the answers it has, and our reviewer gets it.";
      return "Ledger Desk is checking this week. Our reviewer approves it before anything goes back to you.";
    case "sent-back":
      return "Checked, approved by our reviewer and sent back. The spreadsheet is ready.";
    case "rejected":
      return NOT_APPROVED;
    case "review-expired":
      return NOT_IN_TIME;
    case "blocked":
      return "The check stopped on something a person must look at." + (process.why ? " " + process.why : "");
    case "changed":
      return "The week changed during its check, so the check stopped. A person must look at it.";
    case "stopped":
      return "The check was stopped. Nothing went back.";
    case "over-budget":
      return "The check stopped: the day's budget for checks ran out. A person must start it again.";
    case "outcome-unknown":
      return "Nobody knows yet how the check's last step ended. A person must settle it.";
    case "failed":
      return "The check failed. A person must look at the week.";
    default:
      return "The week's state: " + String(process.state) + ".";
  }
}

function openingWords() {
  const count = desk.questions.length;
  const many = count === 1 ? "One question" : count + " questions";
  if (count === 0) return noneWords();
  if (me.role !== "builder") return many + (count === 1 ? " waits" : " wait") + " for the builder's answer this week.";
  if (ended() || withReviewer()) return (ended() ? "This week's check is over, and " : "This week's check is done, and ") + midSentence(many) + " stayed open. You can still answer: your words are kept with the week's records, but this check won't read them.";
  return many + " for you this week. Answer each below. If you don't know, say so: a guess would make a wrong line in your checked week.";
}

// The questions come from the week's check, so none yet doesn't mean nothing is needed. One that has an answer
// isn't here, but it isn't settled either: an answer fills nothing in by itself, so nothing says "none is open".
function noneWords() {
  if (ended()) return "No question waits for an answer. This week's check is over.";
  if (withReviewer()) return "No question waits for an answer. This week's check is done, so no more will come.";
  // A start that is only recorded isn't a check under way yet.
  if (underWay() && desk.process.state !== "starting") return "No question waits for an answer so far. This week is still being checked, so one may still come.";
  return "No questions yet. They come once this week's check starts.";
}

function readOnlyWords() {
  if (me.role === "reviewer") return "You decide weeks from your approval link. Only a builder sends messages and answers here.";
  if (me.role === "viewer") return "You can read this week. Only a builder sends messages and answers.";
  return "Only a builder sends messages and answers.";
}

function stillOpenWords() {
  const count = desk.questions.length;
  return count === 0 ? "No question waits for your answer now." : count === 1 ? "One question still waits for your answer." : count + " questions still wait for your answer.";
}

// ------------------------------------------------------------------ the conversation

function ledgerTurn(words, aside) {
  return el("li", { class: "msg" }, el("p", { class: "msg__who" }, "Ledger Desk"), el("p", { class: "msg__words" }, words), aside ? el("p", { class: "msg__status" }, aside) : null);
}

// Where a question is about, and what it asks, from its ID and its words.
function partsOf(question) {
  const parts = question.id.split(":");
  if (parts[0] === "field" && parts.length === 3) return { where: "Bank line " + parts[1], what: lineWords(question.line), ask: wordFor(FIELD_ASKS, parts[2], "About its " + parts[2]), why: question.reason };
  if ((parts[0] === "paper" && parts.length === 3) || (parts[0] === "duplicate" && parts.length >= 4)) return { where: "Paper " + parts[1], what: typeof question.fileName === "string" ? question.fileName : "", ask: question.reason, why: null };
  return { where: question.id, what: "", ask: question.reason, why: null };
}

// The payment a question is about, as the bank gave it: its date, words and amount. The amount stays
// text, with commas between its thousands: it is never made a number here.
function moneyWords(currency, amount) {
  return currency + " " + String(amount).replace(/\B(?=([0-9]{3})+(?![0-9]))/g, ",");
}

function lineWords(line) {
  if (!line || typeof line !== "object") return "";
  return line.date + ", " + line.words + ", " + moneyWords(line.currency, line.amount) + (line.direction === "in" ? " in" : " out");
}

function midSentence(words) {
  return words.charAt(0).toLowerCase() + words.slice(1);
}

function askBlank(question) {
  const parts = partsOf(question);
  const blank = el(
    "li",
    { class: "ask" },
    el("span", { class: "ask__q", "aria-hidden": "true" }, "?"),
    el("p", { class: "ask__where" }, parts.where),
    parts.what ? el("p", { class: "ask__what" }, parts.what) : null,
    el("p", { class: "ask__words" }, parts.ask),
    parts.why ? el("p", { class: "ask__why" }, "Why Ledger Desk asks: " + parts.why) : null,
  );
  if (me.role === "builder") {
    blank.append(
      el(
        "div",
        { class: "ask__actions" },
        el("button", { class: "btn", type: "button", onclick: () => startAnswer(question) }, "Answer"),
        el("button", { class: "btn", type: "button", onclick: () => notSure(question) }, "Not sure"),
      ),
    );
  }
  return blank;
}

function renderAsks() {
  // Where the keyboard was, so answering one question leaves the person at the next.
  const wasAt = Array.from(desk.askNodes.values()).findIndex((blank) => blank.contains(document.activeElement));
  desk.askNodes = new Map();
  const blanks = desk.questions.map((question) => {
    const blank = askBlank(question);
    desk.askNodes.set(question.id, blank);
    return blank;
  });
  desk.asks.replaceChildren(el("p", { class: "msg__who" }, "Ledger Desk asks"), el("ul", { class: "asks", "aria-label": "Questions to answer" }, blanks));
  // Words that waited with a question someone else has answered meanwhile are shown, so they aren't lost.
  for (const [id, kept] of Array.from(desk.aside)) {
    if (desk.askNodes.has(id)) continue;
    desk.aside.delete(id);
    desk.thread.insertBefore(ledgerTurn("What you typed about " + midSentence(partsOf(kept.question).where) + " wasn't sent: “" + kept.words + "”. That question isn't open any more."), desk.asks);
  }
  // With none open, the conversation above has said so already.
  desk.asks.hidden = blanks.length === 0;
  if (desk.answering && !desk.askNodes.has(desk.answering.id)) desk.answering = null;
  if (desk.composer) renderAnswering();
  if (wasAt !== -1) {
    const next = blanks.length === 0 ? null : blanks[Math.min(wasAt, blanks.length - 1)].querySelector("button");
    if (next) next.focus({ preventScroll: true });
    else if (desk.composer) desk.composer.text.focus({ preventScroll: true });
  }
}

// Once an answer is kept, its pink wipes off before the question leaves the list.
function settle(before) {
  const open = new Set(desk.questions.map((question) => question.id));
  const settled = before.filter((question) => !open.has(question.id)).map((question) => desk.askNodes.get(question.id)).filter(Boolean);
  if (settled.length === 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return renderAsks();
  for (const blank of settled) blank.classList.add("ask--settled");
  const at = desk;
  setTimeout(() => {
    if (desk === at) renderAsks();
  }, 320);
}

function startAnswer(question) {
  const text = desk.composer.text;
  say(desk.composer.note, "");
  if (desk.wordsFor && desk.wordsFor.id !== question.id && text.value !== "") {
    const where = midSentence(partsOf(desk.wordsFor).where);
    if (!desk.askNodes.has(desk.wordsFor.id)) {
      // No question is left for these words to wait with.
      text.focus();
      return say(desk.composer.note, "What you typed about " + where + " is still here, but that question isn't open any more. Send it as a message, or clear it first.", true);
    }
    desk.aside.set(desk.wordsFor.id, { question: desk.wordsFor, words: text.value });
    text.value = "";
    say(desk.composer.note, "What you typed about " + where + " waits with that question: press its “Answer” to go on with it.");
  }
  if (text.value === "" && desk.aside.has(question.id)) {
    text.value = desk.aside.get(question.id).words;
    desk.aside.delete(question.id);
  }
  desk.wordsFor = question;
  desk.answering = question;
  renderAnswering();
  text.focus();
}

function notSure(question) {
  if (desk.sending) return say(desk.composer.note, "Wait a moment: the last message is still on its way. Then press “Not sure” again.", true);
  if (desk.answering && desk.answering.id === question.id) {
    desk.answering = null;
    renderAnswering();
  }
  const turn = personTurn("Not sure.", null, question);
  deliver({ messageId: newId(), answer: { question: question.id, notSure: true } }, turn, null);
}

function personTurn(words, photo, question) {
  const status = el("p", { class: "msg__status" }, "Sending…");
  const turn = el(
    "li",
    { class: "msg msg--person" },
    el("p", { class: "msg__who" }, "You"),
    question ? el("p", { class: "msg__ref" }, "Your answer about " + midSentence(partsOf(question).where)) : null,
    photo ? (photo.preview ? el("img", { class: "msg__photo", src: photo.preview, alt: "The receipt photo you sent" }) : el("p", { class: "data" }, photo.name)) : null,
    words ? el("p", { class: "msg__words" }, words) : null,
    status,
  );
  desk.thread.insertBefore(turn, desk.asks);
  turn.scrollIntoView({ block: "nearest" });
  return { turn: turn, status: status };
}

// Sends a message. The draft is what the composer held, given back for any part that wasn't kept.
async function deliver(message, turn, draft) {
  const at = desk;
  const again = (why) => turn.status.replaceChildren(why, el("button", { class: "btn btn--bare", type: "button", onclick: () => deliver(message, turn, draft) }, "Try again"));
  if (at.sending) return again("Waiting: another message is on its way. ");
  at.sending = true;
  turn.status.textContent = "Sending…";
  const sent = await call("POST", "/api/v1/weeks/" + at.week + "/chat", message);
  at.sending = false;
  if (desk !== at) return;
  say(at.barNote, "");
  if (sent.status === 0 || sent.status >= 500) {
    // Sent again with the same ID, it is kept once, even if the first try arrived.
    turn.unsure = true;
    again("Not confirmed: Ledger Desk may not have this. ");
    return;
  }
  if (sent.status === 401) {
    // Signing in happens here, in place, so what they wrote stays and is then sent.
    turn.status.replaceChildren("Not sent yet: you're signed out.", signInForm("Sign in again, and your message is sent.", () => sendAfterSignIn(at, message, turn, draft)));
    return;
  }
  if (sent.data && sent.data.asks === "late-receipt") return askLateReceipt(at, sent.words, message, turn, draft);
  if (!sent.ok || !sent.data) {
    // An earlier try that was never confirmed may still have arrived.
    turn.status.textContent = (turn.unsure ? "This try wasn't kept, but an earlier one may have been: " : "Not kept: ") + (sent.words || "Ledger Desk refused it.") + " ";
    giveBack(draft, true, true, turn);
    return;
  }
  // Only a refusal is a certain no. Anything else unclear is asked again with the same ID.
  const is = (part, kinds) => Boolean(part && kinds.indexOf(part.status) !== -1);
  const parts = [sent.data.answer, sent.data.message, sent.data.paper];
  const unclear = parts.some((part) => is(part, ["unknown", "failed"]));
  const wordsLost = is(sent.data.answer, ["refused"]) || is(sent.data.message, ["refused"]);
  const photoLost = is(sent.data.paper, ["refused"]);
  if (unclear) {
    turn.unsure = true;
    again("Not confirmed yet. ");
  }
  else turn.status.textContent = wordsLost || photoLost ? "Not all of this was kept. " : "Sent";
  const before = at.questions;
  if (Array.isArray(sent.data.questions)) {
    at.questions = listOf(sent.data.questions);
    // The week waits for answers once. With none missing, or a question only a later check asks, that is over.
    if (at.process && (at.questions.length === 0 || at.questions.some((one) => !before.some((old) => old.id === one.id)))) at.process.answerBy = undefined;
    // A reading of the week that began before this is older now.
    at.shown = ++at.readings;
    at.stateLine.textContent = stateWords();
  }
  at.thread.insertBefore(ledgerTurn(String(sent.data.reply || "Kept.") + " " + stillOpenWords()), at.asks);
  if (at.facts) at.facts.textContent = String(at.questions.length);
  if (!unclear) giveBack(draft, wordsLost, photoLost, turn);
  settle(before);
}

// Our reviewer got the week after this page read it, so Ledger Desk kept nothing yet: a new receipt changes
// the week. The builder says yes here, and the same message goes again with it. The week is read again, for
// the page to show who has it now.
function askLateReceipt(at, words, message, turn, draft) {
  const agreed = Object.assign({}, message, { photo: Object.assign({}, message.photo, { agreed: true }) });
  const yes = el("button", { class: "btn btn--main", type: "button", onclick: () => deliver(agreed, turn, draft) }, "Yes, send it");
  const no = el("button", { class: "btn", type: "button", onclick: () => {
    turn.status.textContent = turn.unsure ? "This try wasn't sent, but an earlier one may have been kept. " : "Not sent. ";
    giveBack(draft, true, true, turn);
  } }, "Not now");
  turn.status.replaceChildren("Not sent yet. " + words + " Send it now?", el("span", { class: "btn-row" }, yes, no));
  turn.turn.scrollIntoView({ block: "nearest" });
  if (desk === at) refreshWeek();
}

// After signing in again: the same person in the same company sends the message; anyone else starts
// anew. A lost connection here leaves the message waiting, with a way to try again.
async function sendAfterSignIn(at, message, turn, draft) {
  if (desk !== at) return;
  turn.status.textContent = "Signed in. Sending…";
  const picked = await call("POST", "/api/auth/organization/set-active", { organizationId: me.company });
  const asked = picked.ok ? await call("GET", "/api/v1/me") : picked;
  if (desk !== at) return;
  if (asked.status === 0 || asked.status === 429 || asked.status >= 500) {
    turn.status.replaceChildren("Not sent yet. ", el("button", { class: "btn btn--bare", type: "button", onclick: () => sendAfterSignIn(at, message, turn, draft) }, "Try again"));
    return;
  }
  if (!asked.ok || !asked.data || asked.data.page !== me.page) return start();
  deliver(message, turn, draft);
}

// Puts what wasn't kept back where the builder writes. If they already began something else there, it
// waits in its own turn, so words for one question never become the answer to another.
function giveBack(draft, words, photo, turn) {
  if (!draft || !desk.composer) return;
  const wordsBack = words && draft.words !== "";
  const photoBack = Boolean(photo && draft.photo);
  if (!wordsBack && !photoBack) return;
  const put = () => {
    if (wordsBack) {
      desk.composer.text.value = draft.words;
      desk.wordsFor = draft.question;
      desk.answering = draft.question && desk.askNodes.has(draft.question.id) ? draft.question : null;
      renderAnswering();
    }
    if (photoBack) {
      desk.photo = draft.photo;
      renderPhoto();
    }
  };
  const empty = () => desk.composer.text.value === "" && !desk.photo;
  if (empty() && !desk.answering) return put();
  const button = el("button", { class: "btn btn--bare", type: "button", onclick: () => {
    if (!empty()) return say(desk.composer.note, "Send or clear what you're writing first.", true);
    button.remove();
    put();
    desk.composer.text.focus();
  } }, "Write this again");
  turn.status.append(" ", button);
}

// ------------------------------------------------------------------ where the builder writes

function composer() {
  const text = el("textarea", { class: "input", id: "message", name: "message", rows: 2, maxlength: MOST_MESSAGE, placeholder: "Type a message, or answer a question above" });
  const answering = el("div", { class: "composer__answering", hidden: true });
  const photo = el("div", { class: "composer__photo", hidden: true });
  const file = el("input", { class: "visually-hidden", type: "file", accept: FILE_TYPES.join(","), onchange: () => pickPhoto(file) });
  const note = el("p", { class: "note", role: "status" });
  const attach = el("label", { class: "btn file-btn" }, file, "Attach a receipt photo");
  const attachNote = el("p", { class: "quiet", id: "attach-note" });
  const first = el("div", { class: "confirm", hidden: true });
  desk.composer = { text: text, answering: answering, photo: photo, first: first, note: note, file: file, attach: attach, attachNote: attachNote };
  renderAttach();
  // An empty box holds nobody's words: what is typed next is a message, until a question is picked.
  text.addEventListener("input", () => {
    if (text.value === "" && !desk.answering) desk.wordsFor = null;
  });
  text.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      sendFromComposer();
    }
  });
  return el(
    "form",
    {
      class: "composer",
      novalidate: true,
      onsubmit: (event) => {
        event.preventDefault();
        sendFromComposer();
      },
    },
    answering,
    el("label", { class: "visually-hidden", for: "message" }, "Your message"),
    text,
    photo,
    first,
    el("div", { class: "composer__row" }, attach, el("button", { class: "btn btn--main", type: "submit" }, "Send")),
    attachNote,
    note,
  );
}

// A receipt belongs to a week whose bank export is in: until then none can be attached. Once our reviewer has
// the week, a new one changes what they approve, so the page says what that does.
function renderAttach() {
  if (!desk.composer) return;
  const ready = Boolean(desk.process && desk.process.exportIn);
  desk.composer.file.disabled = !ready;
  desk.composer.attach.classList.toggle("is-off", !ready);
  const words = !ready ? "Add the week's bank export first. Then you can send receipts." : withReviewer() ? "Our reviewer has this week now. A new receipt changes the week, so it won't go back until a person has looked at it." : "";
  desk.composer.attachNote.textContent = words;
  desk.composer.attachNote.hidden = words === "";
}

// Sending a receipt then takes a yes of its own.
function askFirst() {
  const no = el("button", { class: "btn", type: "button", onclick: () => { renderPhoto(); desk.composer.text.focus(); } }, "Not now");
  const yes = el("button", { class: "btn btn--main", type: "button", onclick: () => { desk.photo.agreed = true; sendFromComposer(); } }, "Yes, send it");
  desk.composer.first.replaceChildren(el("p", {}, "Our reviewer has this week now. If you send this receipt, the week won't go back until a person has looked at it. Send it now?"), el("div", { class: "btn-row" }, yes, no));
  desk.composer.first.hidden = false;
  no.focus();
}

function renderAnswering() {
  const box = desk.composer.answering;
  box.replaceChildren();
  box.hidden = !desk.answering;
  for (const blank of desk.askNodes.values()) blank.classList.remove("is-answering");
  desk.composer.text.maxLength = desk.answering ? MOST_ANSWER : MOST_MESSAGE;
  if (!desk.answering) {
    desk.composer.text.placeholder = "Type a message, or answer a question above";
    return;
  }
  const parts = partsOf(desk.answering);
  add(box, [
    el("span", {}, "Answering: " + parts.where + (parts.what ? " (" + parts.what + ")" : "") + ". " + parts.ask),
    el(
      "button",
      {
        class: "btn btn--bare",
        type: "button",
        onclick: () => {
          desk.answering = null;
          renderAnswering();
        },
      },
      "Cancel",
    ),
  ]);
  desk.composer.text.placeholder = "Your answer, in your own words (500 characters at most)";
  const blank = desk.askNodes.get(desk.answering.id);
  if (blank) blank.classList.add("is-answering");
}

function pickPhoto(input) {
  const chosen = input.files && input.files[0];
  input.value = "";
  if (!chosen) return;
  const at = desk;
  const note = desk.composer.note;
  if (FILE_TYPES.indexOf(chosen.type) === -1) return say(note, "Send a receipt as a JPEG, PNG, GIF or WebP photo, or as a PDF.", true);
  if (chosen.size > MOST_FILE_BYTES) return say(note, "That file is over 5 MB. Send a smaller photo.", true);
  const reader = new FileReader();
  reader.addEventListener("load", () => {
    if (desk !== at) return;
    const url = String(reader.result);
    const name = (chosen.name || "receipt").slice(-255);
    desk.photo = { name: name, base64: url.slice(url.indexOf(",") + 1), preview: chosen.type.indexOf("image/") === 0 ? URL.createObjectURL(chosen) : null };
    renderPhoto();
    say(note, "");
  });
  reader.addEventListener("error", () => say(note, "That file couldn't be read. Try another.", true));
  reader.readAsDataURL(chosen);
}

function renderPhoto() {
  const box = desk.composer.photo;
  desk.composer.first.hidden = true;
  box.replaceChildren();
  box.hidden = !desk.photo;
  if (!desk.photo) return;
  add(box, [
    desk.photo.preview ? el("img", { class: "composer__thumb", src: desk.photo.preview, alt: "" }) : el("span", { class: "tag" }, "PDF"),
    el("span", { class: "data composer__name" }, desk.photo.name),
    el(
      "button",
      {
        class: "btn btn--bare",
        type: "button",
        onclick: () => {
          desk.photo = null;
          renderPhoto();
        },
      },
      "Remove",
    ),
  ]);
}

function sendFromComposer() {
  const parts = desk.composer;
  if (desk.sending) return say(parts.note, "Wait a moment: the last message is still on its way.");
  const words = parts.text.value.trim();
  if (desk.answering && words === "") return say(parts.note, "Type your answer, or press “Not sure” on the question.", true);
  if (words === "" && !desk.photo) return say(parts.note, "Type a message or attach a receipt photo first.", true);
  if (desk.answering && words.length > MOST_ANSWER) return say(parts.note, "An answer holds 500 characters at most. Yours has " + words.length + ".", true);
  if (desk.photo && !desk.photo.agreed && withReviewer()) return askFirst();
  const message = { messageId: newId() };
  const draft = { words: words, photo: desk.photo, question: desk.answering };
  if (words !== "") message.text = words;
  if (desk.answering) message.answer = { question: desk.answering.id };
  if (desk.photo) message.photo = Object.assign({ fileName: desk.photo.name, base64: desk.photo.base64 }, desk.photo.agreed ? { agreed: true } : {});
  const turn = personTurn(words, desk.photo, desk.answering);
  parts.text.value = "";
  desk.photo = null;
  renderPhoto();
  desk.answering = null;
  desk.wordsFor = null;
  renderAnswering();
  say(parts.note, "");
  deliver(message, turn, draft);
}

// ------------------------------------------------------------------ the panels beside it

function weekPanels() {
  return me.role === "reviewer" ? [weekPanel(), approvalsPanel()] : [weekPanel()];
}

function renderWeekPanels() {
  const before = desk.weekPanels;
  const was = document.activeElement;
  const wasThere = before.some((panel) => panel.contains(was));
  desk.weekPanels = weekPanels();
  before[0].before(...desk.weekPanels);
  for (const panel of before) panel.remove();
  // Back where the keyboard was, if that is still on the page.
  if (wasThere) (was.isConnected ? was : desk.stateLine).focus({ preventScroll: true });
}

function weekPanel() {
  const process = desk.process;
  // Once the check has started, by itself or not, nobody needs to say that everything is sent.
  const canStart = !process || process.state === "waiting";
  desk.facts = el("dd", {}, String(desk.questions.length));
  const panel = el(
    "section",
    { class: "panel", "aria-labelledby": "week-panel" },
    el("h2", { class: "panel__title", id: "week-panel" }, "This week"),
    el("dl", { class: "facts" }, el("dt", {}, "Bank export"), el("dd", {}, process && process.exportIn ? "In" : "Not in yet"), el("dt", {}, "Everything sent"), el("dd", {}, process && process.sentEverything ? "Yes" : canStart ? "Not yet" : "Checked without it"), el("dt", {}, "Questions to answer"), desk.facts),
  );
  if (process && process.state === "sent-back") {
    const week = desk.week;
    const note = el("p", { class: "note", role: "status" });
    const button = el("button", { class: "btn btn--main", type: "button", onclick: async () => {
      button.disabled = true;
      const wrong = await download("/api/v1/weeks/" + week + "/spreadsheet", "ledger-desk-" + week + ".xlsx");
      button.disabled = false;
      say(note, wrong || "Downloaded.", wrong !== "");
    } }, "Download the checked week");
    panel.append(button, note);
  }
  // One for as long as the week is open: a file waiting in it, or what it asks, stays when the panel is drawn anew.
  if (me.role === "builder" && !(process && process.exportIn)) panel.append(desk.exportControl || (desk.exportControl = exportControl()));
  if (me.role === "builder" && canStart && !(process && process.sentEverything)) panel.append(sentEverythingControl());
  if (underWay()) panel.append(el("button", { class: "btn", type: "button", onclick: lookAgain }, "Look again"));
  return panel;
}

// Two rows of the export that say the same are both kept: only the builder can tell whether the bank
// listed one payment twice.
function importedWords(data) {
  const balances = ["opening", "closing"].filter((which) => typeof data[which] === "string").map((which) => (which === "opening" ? "an" : "a") + " " + which + " balance of " + moneyWords(data.currency, data[which]));
  const notPaid = balances.length === 0 ? "" : " It also gives " + balances.join(" and ") + (balances.length === 1 ? ", which isn't counted as a payment." : ", which aren't counted as payments.");
  const lines = "The bank export is in: " + data.lines + (data.lines === 1 ? " bank line." : " bank lines.") + notPaid;
  const twins = Array.isArray(data.notices) ? data.notices : [];
  if (twins.length === 0) return lines;
  return [
    lines + " Check these, which say the same as an earlier line. Each is kept, as the bank gave it: if one payment is there twice, tell Ledger Desk in a message.",
    el("ul", { class: "stack" }, twins.map((twin) => el("li", {}, "Bank line " + twin.line + (twin.date ? " (" + lineWords(twin) + ")" : "") + " " + midSentence(String(twin.text))))),
  ];
}

function reasonOf(data) {
  if (data && typeof data === "object" && typeof data.reason === "string") return data.reason;
  return "";
}

function exportControl() {
  const note = el("div", { class: "note", role: "status" });
  const at = desk;
  // The file doesn't show whether 04/01 is 4 January or 1 April, and Ledger Desk never guesses: the builder
  // says, and the same file is sent again as a new request.
  const askOrder = (request) => {
    const answer = (order, words) => el("button", { class: "btn", type: "button", onclick: () => send(Object.assign({}, request, { requestId: newId(), dateOrder: order })) }, words);
    say(note, "");
    note.replaceChildren(
      el("p", {}, "This file doesn't show whether the day or the month comes first in its dates. Nothing was imported. Which is it, in dates such as 04/01?"),
      el("div", { class: "btn-row" }, answer("day-first", "The day comes first"), answer("month-first", "The month comes first")),
    );
  };
  // The same file sent again after a lost answer keeps its request ID, so it is imported once.
  const offerAgain = (words, request) => {
    say(note, words + " ", true);
    note.append(el("button", { class: "btn btn--bare", type: "button", onclick: () => send(request) }, "Try again"));
  };
  const send = async (request) => {
    if (at.sending) return offerAgain("Wait a moment: what you sent is still on its way.", request);
    at.sending = true;
    say(note, "Sending the bank export…");
    const sent = await call("POST", "/api/v1/weeks/" + at.week + "/export", request);
    at.sending = false;
    if (desk !== at) return;
    if (sent.ok && sent.data && sent.data.status === "imported") return refreshWeek(importedWords(sent.data), { exportIn: true });
    if (sent.ok && sent.data && sent.data.asks === "date-order" && !request.dateOrder) return askOrder(request);
    if (sent.ok && sent.data && sent.data.alreadyIn) return refreshWeek(reasonOf(sent.data), { exportIn: true });
    const unclear = sent.data && (sent.data.status === "unknown" || sent.data.status === "failed");
    if (sent.status === 0 || sent.status >= 500 || unclear) return offerAgain("Ledger Desk didn't confirm the bank export.", request);
    say(note, sent.words || reasonOf(sent.data) || "The bank export wasn't taken.", true);
  };
  const file = el("input", {
    class: "visually-hidden",
    type: "file",
    accept: ".csv,text/csv",
    onchange: async () => {
      const chosen = file.files && file.files[0];
      file.value = "";
      if (!chosen) return;
      const bytes = await chosen.arrayBuffer().catch(() => null);
      // Another week was opened while the file was read: it belongs to neither until it is picked again.
      if (desk !== at) return;
      if (bytes === null) return say(note, "That file couldn't be read. Try another.", true);
      const csv = lettersOf(bytes);
      if (csv === null) return say(note, "Some letters in this file can't be read, so a name in it could come out wrong. Open it in Excel or Google Sheets, save it as “CSV UTF-8”, and add that file.", true);
      if (csv.length > MOST_EXPORT_CHARACTERS) return say(note, "That file is too large for one week's bank export.", true);
      send({ requestId: newId(), csv: csv, fileName: (chosen.name || "export.csv").slice(-255) });
    },
  });
  return el("div", { class: "panel__part stack" }, el("p", {}, "Add the week's bank export, as the bank gave it."), el("label", { class: "btn file-btn" }, file, "Add the bank export (CSV)"), note);
}

// The file's words, or null when they aren't UTF-8: read anyway, a payee's name would lose its letters.
function lettersOf(bytes) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch (error) {
    return null;
  }
}

function startWords(start) {
  if (!start || typeof start !== "object") return "Thanks: that's recorded.";
  if (start.status === "started") return "Thanks. The week's check has started.";
  if (start.status === "already") return "The week's check had already started.";
  if (start.status === "starting") return "Thanks: that's recorded. The week's check usually starts within the hour. There's nothing more you need to do now.";
  if (!(desk.process && desk.process.exportIn)) return "Thanks: that's recorded. The check needs the week's bank export: add it, and Ledger Desk takes it from there.";
  return "Thanks: that's recorded. The week's check hasn't started yet. There's nothing more you need to do now.";
}

function sentEverythingControl() {
  const at = desk;
  const requestId = newId();
  const box = el("div", { class: "panel__part stack" });
  const note = el("p", { class: "note", role: "status" });
  const ask = el("button", { class: "btn", type: "button", onclick: () => { box.replaceChildren(confirm, note); yes.focus(); } }, "I've sent everything");
  const yes = el(
    "button",
    {
      class: "btn btn--main",
      type: "button",
      onclick: async () => {
        if (at.sending) return say(note, "Wait a moment: what you sent is still on its way.", true);
        at.sending = true;
        yes.disabled = true;
        const sent = await call("POST", "/api/v1/weeks/" + at.week + "/sent-everything", { requestId: requestId });
        at.sending = false;
        yes.disabled = false;
        if (desk !== at) return;
        if (sent.ok && sent.data && sent.data.status === "recorded") {
          const under = sent.data.start && ["started", "already", "starting"].indexOf(sent.data.start.status) !== -1 && !ended();
          return refreshWeek(() => startWords(sent.data.start), under ? { sentEverything: true, state: sent.data.start.status === "starting" ? "starting" : "started" } : { sentEverything: true });
        }
        say(note, sent.words || reasonOf(sent.data) || "That wasn't recorded.", true);
      },
    },
    "Yes, start the check",
  );
  const no = el("button", { class: "btn", type: "button", onclick: () => { box.replaceChildren(intro, ask, note); ask.focus(); } }, "Not yet");
  const intro = el("p", {}, "When the export, your receipts and your answers are in, tell Ledger Desk to check the week.");
  const confirm = el("div", { class: "confirm" }, el("p", {}, "Start the week's check now? Ledger Desk checks what you sent so far. You can still answer its questions after."), el("div", { class: "btn-row" }, yes, no));
  box.append(intro, ask, note);
  return box;
}

function approvalsPanel() {
  const list = el("ul", { class: "stack" }, el("li", { class: "quiet" }, "Looking for your approvals…"));
  call("GET", "/api/v1/weeks/" + desk.week + "/approvals").then((asked) => {
    const approvals = asked.ok && asked.data && Array.isArray(asked.data.approvals) ? asked.data.approvals : [];
    if (approvals.length === 0) list.replaceChildren(el("li", { class: "quiet" }, asked.ok ? "No approval names you in this week." : asked.words || "Your approvals couldn't be read."));
    else list.replaceChildren(...approvals.map(approvalRow));
  });
  return el("section", { class: "panel", "aria-labelledby": "approvals-panel" }, el("h2", { class: "panel__title", id: "approvals-panel" }, "Your approvals"), list);
}

// Only a link to Ledger Desk's own review page is ever offered.
function reviewLink(link) {
  if (typeof link !== "string") return null;
  if (link.indexOf("/review?token=") === 0) return link;
  if (link.indexOf(location.origin + "/review?token=") === 0) return link.slice(location.origin.length);
  return null;
}

function approvalRow(approval) {
  const link = reviewLink(approval.link);
  const waiting = approval.status === "waiting";
  return el(
    "li",
    { class: "approval" },
    el("p", {}, el("span", { class: "data" }, String(approval.id)), " ", wordFor(APPROVAL_WORDS, approval.status, String(approval.status)), "."),
    waiting ? el("p", { class: "quiet" }, "Its link works until " + when(approval.expiresAt) + ".") : null,
    waiting && link ? el("a", { class: "btn btn--main", href: link }, "Open the review page") : null,
  );
}

function peoplePanel() {
  const roles = me.role === "founder" ? ["builder", "viewer", "reviewer"] : ["builder", "viewer"];
  const email = el("input", { class: "input", id: "invite-email", type: "email", autocomplete: "off", maxlength: 254, required: true });
  const role = el("select", { class: "input", id: "invite-role" }, roles.map((name) => el("option", { value: name }, wordFor(ROLE_OFFERS, name, name))));
  const inviteNote = el("p", { class: "note", role: "status" });
  const button = el("button", { class: "btn", type: "submit" }, "Invite");
  const invite = el(
    "form",
    {
      class: "stack",
      novalidate: true,
      onsubmit: async (event) => {
        event.preventDefault();
        const address = email.value.trim();
        if (address === "" || !email.checkValidity()) return say(inviteNote, "Type the address to invite.", true);
        if (button.disabled) return;
        button.disabled = true;
        const sent = await call("POST", "/api/v1/invitations", { email: address, role: role.value });
        button.disabled = false;
        if (sent.ok && sent.data) {
          email.value = "";
          return say(inviteNote, "Invited " + sent.data.invited + " as a " + wordFor(ROLE_WORDS, sent.data.role, String(sent.data.role)).toLowerCase() + ". They sign in with that address and accept, within 48 hours.");
        }
        say(inviteNote, sent.words || "The invitation wasn't made.", true);
      },
    },
    el("div", { class: "field" }, el("label", { class: "field__label", for: "invite-email" }, "Invite someone by email"), email),
    el("div", { class: "field" }, el("label", { class: "field__label", for: "invite-role" }, "As"), role),
    button,
    inviteNote,
  );
  return el("section", { class: "panel", "aria-labelledby": "people-panel" }, el("h2", { class: "panel__title", id: "people-panel" }, "People"), invite, removeForm());
}

function removeForm() {
  const email = el("input", { class: "input", id: "remove-email", type: "email", autocomplete: "off", maxlength: 254, required: true });
  const note = el("p", { class: "note", role: "status" });
  const actions = el("div", { class: "btn-row" });
  const ask = el("button", { class: "btn", type: "submit" }, "Remove");
  actions.append(ask);
  const form = el(
    "form",
    {
      class: "panel__part stack",
      novalidate: true,
      onsubmit: (event) => {
        event.preventDefault();
        const address = email.value.trim();
        if (address === "" || !email.checkValidity()) return say(note, "Type the address of the person to remove.", true);
        say(note, "");
        const yes = el(
          "button",
          {
            class: "btn btn--main",
            type: "button",
            onclick: async () => {
              yes.disabled = true;
              const done = await call("POST", "/api/v1/members/remove", { email: address });
              actions.replaceChildren(ask);
              if (done.ok && done.data) {
                email.value = "";
                if (done.data.withdrawn) return say(note, "The invitation to " + done.data.withdrawn + " no longer works.");
                return say(note, done.data.removed + " is no longer a member. Their next request is refused, and invitations they sent no longer work.");
              }
              say(note, done.words || "Nobody was removed.", true);
            },
          },
          "Yes, remove",
        );
        const no = el("button", { class: "btn", type: "button", onclick: () => actions.replaceChildren(ask) }, "Cancel");
        actions.replaceChildren(el("div", { class: "confirm" }, el("p", {}, "Remove " + address + "? They lose this company's weeks at once. An invitation still waiting for them stops working."), el("div", { class: "btn-row" }, yes, no)));
      },
    },
    el("div", { class: "field" }, el("label", { class: "field__label", for: "remove-email" }, "Remove someone, or take back an invitation"), email),
    actions,
    note,
  );
  return form;
}
`;
