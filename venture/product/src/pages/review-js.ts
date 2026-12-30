// Our reviewer's page's script, served at /app/review.js (spec.md, section 13.5). My co-founder's draft of
// 28 December 2026. Plain JavaScript for the browser, kept here as text, so it holds no backtick and no
// dollar-brace.
export const REVIEW_JS = String.raw`// Our reviewer's page at /review (spec.md, section 13.5), opened from the approval link.
// - Opening the page decides nothing. Our reviewer signs in with a code, as the reviewer the link
//   names, then approves or rejects the week, with a reason.
// - The link is kept in this page's memory only. It leaves the address bar at once, so it isn't shown,
//   kept in the browser's history or sent with the page's own requests.
// - What the page shows about the link is for reading only: Ledger Desk checks the link, the person
//   signed in and their role again when the decision arrives.
import { call, card, el, problem, say, show, signInForm, signOut, when } from "/app/common.js";
import { showWeek } from "/app/week-screen.js";

const main = document.getElementById("main");
const token = new URLSearchParams(location.search).get("token") || "";
if (location.search !== "") history.replaceState(null, "", location.pathname);
const link = claimsOf(token);

start();

// What the link says: its company, week, approval and when it expires, as base64url JSON before the dot.
function claimsOf(value) {
  try {
    const part = value.split(".")[0].replace(/-/g, "+").replace(/_/g, "/");
    const claims = JSON.parse(atob(part + "====".slice(0, (4 - (part.length % 4)) % 4)));
    return claims && typeof claims === "object" ? claims : null;
  } catch (error) {
    return null;
  }
}

function aboutTheLink() {
  if (!link) return null;
  const rows = [];
  if (typeof link.week === "string" && /^[0-9]{4}-W[0-9]{2}$/.test(link.week)) rows.push(el("dt", {}, "Week"), el("dd", { class: "data" }, link.week));
  if (typeof link.company === "string") rows.push(el("dt", {}, "Company"), el("dd", { class: "data" }, link.company));
  if (typeof link.expires === "number") rows.push(el("dt", {}, "Link works until"), el("dd", {}, when(link.expires)));
  return rows.length === 0 ? null : el("dl", { class: "facts" }, rows);
}

async function start() {
  if (token === "" || link === null) {
    return show(main, card("Open this page from your link", "This page opens from the approval link Ledger Desk sent you. The link says which week you're deciding."));
  }
  if (typeof link.expires === "number" && Date.now() >= link.expires) {
    return show(main, card("This link has expired", "Its 24 hours have passed, so the week didn't go back on it. A person must look at the week.", aboutTheLink()));
  }
  const session = await call("GET", "/api/auth/organization/list");
  if (session.status === 401) return show(main, card("Decide a week", "", aboutTheLink()), signInForm("Sign in as the reviewer this link names. Then you approve or reject the week.", start));
  if (!session.ok) return show(main, problem(session.words || "Ledger Desk couldn't open this page.", start));
  // The week itself comes first (step 22), read as the reviewer the link names. The decision still can be
  // sent without it: Ledger Desk checks everything again when it arrives.
  const place = el("section", { class: "card", "aria-label": "The week" }, el("p", { class: "quiet" }, "Opening the week…"));
  show(main, place, decision());
  const week = await call("POST", "/review/week", { token: token });
  if (week.ok && week.data) showWeek(place, week.data);
  else place.replaceChildren(el("p", { class: "note", role: "status" }, week.words || "The week can't be shown now. Don't approve a week you haven't seen."));
}

async function signInAgain() {
  await signOut();
  start();
}

function choice(value, words) {
  return el("label", { class: "choice" }, el("input", { type: "radio", name: "decision", value: value, required: true }), el("span", {}, words));
}

function decision() {
  const note = el("p", { class: "note", role: "status" });
  const reason = el("textarea", { class: "input", id: "reason", name: "reason", rows: 3, maxlength: 2000, "aria-describedby": "reason-hint" });
  const send = el("button", { class: "btn btn--main", type: "submit" }, "Send my decision");
  const form = el(
    "form",
    {
      class: "stack",
      novalidate: true,
      onsubmit: async (event) => {
        event.preventDefault();
        const chosen = form.querySelector("input[name=decision]:checked");
        if (!chosen) return say(note, "Choose approve or reject first.", true);
        send.disabled = true;
        say(note, "Sending your decision…");
        const words = reason.value.trim();
        const sent = await call("POST", "/review", words === "" ? { token: token, decision: chosen.value } : { token: token, decision: chosen.value, reason: words });
        send.disabled = false;
        if (sent.ok) return show(main, card(chosen.value === "approve" ? "Approved" : "Rejected", sent.words, aboutTheLink()));
        if (sent.status === 401) return show(main, signInForm("You're signed out. Sign in again as the reviewer this link names.", start));
        if (sent.status === 409) return show(main, card("Already decided", sent.words, aboutTheLink()));
        if (sent.status === 410) return show(main, card("This link has expired", sent.words, aboutTheLink()));
        say(note, sent.words || "Your decision wasn't recorded. Try again.", true);
        if (sent.status === 403) note.append(" ", el("button", { class: "btn btn--bare", type: "button", onclick: signInAgain }, "Sign in as someone else"));
      },
    },
    el("fieldset", { class: "choices" }, el("legend", { class: "field__label" }, "Your decision"), choice("approve", "Approve the week"), choice("reject", "Reject the week: nothing goes back")),
    el(
      "div",
      { class: "field" },
      el("label", { class: "field__label", for: "reason" }, "Your reason"),
      el("p", { class: "field__hint", id: "reason-hint" }, "Kept with the week's records. Most useful when you reject."),
      reason,
    ),
    send,
    note,
  );
  return el(
    "section",
    { class: "card", "aria-labelledby": "decide-title" },
    el("h1", { class: "card__title", id: "decide-title" }, "Decide this week"),
    aboutTheLink(),
    form,
    el("p", {}, el("button", { class: "btn btn--bare", type: "button", onclick: signInAgain }, "Sign out")),
  );
}
`;
