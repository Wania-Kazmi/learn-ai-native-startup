// The script of the page that asks whether an AI app may connect, served at /app/connect.js (spec.md,
// section 14). My co-founder's draft of 29 December 2026. Plain JavaScript for the browser, kept here as
// text, so it holds no backtick and no dollar-brace.
export const CONNECT_JS = String.raw`// The page at /app/connect: Claude or ChatGPT sent this person here to connect Ledger Desk.
// - The person signs in, sees which company the app would see, and allows it or not.
// - The yes carries this page's word for that company, so a company picked since in another tab is never
//   agreed for by mistake.
// - The app's request is signed by Ledger Desk and goes back unchanged. It works for 10 minutes.
import { call, card, el, openedAs, problem, say, show, signInForm, signOut } from "/app/common.js";

const main = document.getElementById("main");
const request = location.search.slice(1);
const asked = new URLSearchParams(request);
const app = asked.get("client_id") || "";
const ROLE_WORDS = {
  builder: "See your weeks, open questions and totals. Record the answers you give. Give you a link to send a receipt. Start a week's check, after you say yes. Tell you when a week needs you, if you ask it to.",
  viewer: "See your weeks, open questions and totals. It can't change anything.",
  reviewer: "See weeks, open questions and totals. Give you the link to review a week. Tell you when a week waits for you, if you ask it to.",
  founder: "See weeks, open questions and totals.",
};

start();

async function start() {
  if (asked.has("error") || app === "" || !asked.has("sig")) {
    return show(main, card("Start from Claude or ChatGPT", "This connection can't be read. Go back to the app and connect Ledger Desk again."));
  }
  openedAs(null);
  show(main, el("p", { class: "quiet" }, "Opening the page…"));
  const me = await call("GET", "/api/v1/me");
  if (me.status === 401) return show(main, signInForm("Sign in to connect Ledger Desk to your AI app.", start));
  if (me.status === 409 || me.status === 403) return pick();
  if (!me.ok) return show(main, problem(me.words || "Ledger Desk couldn't open this page.", start));
  openedAs(me.data.page);
  const answers = await Promise.all([call("GET", "/api/auth/oauth2/public-client?client_id=" + encodeURIComponent(app)), call("GET", "/api/auth/organization/list")]);
  const known = answers[0];
  if (known.status === 0 || known.status === 429 || known.status >= 500) return show(main, problem(known.words || "Ledger Desk couldn't open this page.", start));
  if (!known.ok) return show(main, card("Start from Claude or ChatGPT", "Ledger Desk doesn't know this app. Go back and connect again."));
  ask(me.data, String(known.data.client_name || "An AI app"), nameOf(answers[1], me.data.company));
}

function nameOf(listed, company) {
  const found = listed.ok && Array.isArray(listed.data) ? listed.data.find((one) => one && one.id === company) : null;
  return found && found.name ? String(found.name) : company;
}

// Where the app's own address is, so a name alone never decides.
function hostOf(address) {
  try {
    return new URL(address).host;
  } catch (error) {
    return address;
  }
}

function ask(me, name, company) {
  const note = el("p", { class: "note", role: "status" });
  const allow = el("button", { class: "btn btn--main", type: "button", onclick: () => decide(true) }, "Allow");
  const refuse = el("button", { class: "btn", type: "button", onclick: () => decide(false) }, "Don't allow");
  show(
    main,
    card(
      "Connect " + name + "?",
      "It would see the records of this one company, as you.",
      el(
        "dl",
        { class: "facts" },
        el("dt", {}, "App"),
        el("dd", { class: "data" }, hostOf(app)),
        el("dt", {}, "Company"),
        el("dd", {}, company),
        el("dt", {}, "You"),
        el("dd", { class: "data" }, me.email),
        el("dt", {}, "It can"),
        el("dd", {}, ROLE_WORDS[me.role] || "Only what your role allows."),
        el("dt", {}, "It can't"),
        el("dd", {}, "Approve a week, delete anything, or see another company."),
        el("dt", {}, "For how long"),
        el("dd", {}, "Until you disconnect it in that app, or the app hasn't used it for 30 days. Telling you about your weeks counts as use. Signing out here doesn't end it."),
      ),
      el("p", { class: "quiet" }, "What it reads is then also kept in your account with that app, under its own terms."),
      el("div", { class: "btn-row" }, allow, refuse),
      note,
      el("p", {}, el("button", { class: "btn btn--bare", type: "button", onclick: pick }, "Use another company"), " ", el("button", { class: "btn btn--bare", type: "button", onclick: leave }, "Sign out")),
    ),
  );

  async function decide(yes) {
    allow.disabled = refuse.disabled = true;
    say(note, yes ? "Connecting…" : "Going back…");
    const done = await call("POST", "/api/auth/oauth2/consent", { accept: yes, oauth_query: request });
    if (done.ok && done.data && safe(done.data.url)) return location.assign(done.data.url);
    allow.disabled = refuse.disabled = false;
    if (done.status === 409) return say(note, done.words, true);
    say(note, "That didn't work. The request lasts 10 minutes: go back to the app and connect again.", true);
  }
}

// Back to the app: over HTTPS, or to an app on this same computer.
function safe(address) {
  try {
    const url = new URL(address);
    return url.protocol === "https:" || (url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].indexOf(url.hostname) !== -1);
  } catch (error) {
    return false;
  }
}

async function pick() {
  openedAs(null);
  const listed = await call("GET", "/api/auth/organization/list");
  if (listed.status === 401) return start();
  if (!listed.ok || !Array.isArray(listed.data)) return show(main, problem(listed.words || "Your companies couldn't be read.", start));
  if (listed.data.length === 0) {
    return show(main, card("Ask for an invitation", "You're signed in, but you belong to no company yet. Open your invitation first, then connect again.", el("div", { class: "btn-row" }, el("button", { class: "btn", type: "button", onclick: leave }, "Sign out"))));
  }
  const note = el("p", { class: "note", role: "status" });
  const choose = async (company) => {
    const picked = await call("POST", "/api/auth/organization/set-active", { organizationId: company });
    if (picked.ok) return start();
    say(note, picked.words || "That company couldn't be opened.", true);
  };
  show(
    main,
    card(
      "Which company?",
      "The app sees only the one you pick.",
      el("ul", { class: "stack" }, listed.data.map((one) => el("li", {}, el("button", { class: "btn btn--wide", type: "button", onclick: () => choose(one.id) }, String(one.name || one.id))))),
      note,
    ),
  );
}

async function leave() {
  await signOut();
  start();
}
`;
