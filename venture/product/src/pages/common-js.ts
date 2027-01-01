// What Ledger Desk's pages share, served at /app/common.js (spec.md, sections 13.5 and 13.6). My
// co-founder's draft of 28 December 2026. Plain JavaScript for the browser, kept here as text, so it
// holds no backtick and no dollar-brace.
export const COMMON_JS = String.raw`// Ledger Desk's pages: what the builder's page and our reviewer's page share.
// - el() builds what a page shows. Every word is put on the page as text, never as HTML, so words
//   that came back from Ledger Desk can never become a script.
// - call() asks Ledger Desk's own API, with the session's cookie, as the browser sends it.
// - signInForm() signs a person in with a 6-digit code sent to their email address. No passwords.

export function el(tag, attributes, ...children) {
  const node = document.createElement(tag);
  const given = attributes || {};
  for (const name of Object.keys(given)) {
    const value = given[name];
    if (value === null || value === undefined || value === false) continue;
    // A listener is a function, never words written into an attribute.
    if (name.slice(0, 2) === "on") {
      if (typeof value === "function") node.addEventListener(name.slice(2), value);
      continue;
    }
    node.setAttribute(name, value === true ? "" : String(value));
  }
  return add(node, children);
}

export function add(node, children) {
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    if (Array.isArray(child)) add(node, child);
    else node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

// Shows one thing in place of what the main area held, and starts a screen reader there.
export function show(main, ...children) {
  main.replaceChildren();
  add(main, children);
  main.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

// A note under a form: words, marked when something went wrong.
export function say(note, words, bad) {
  note.textContent = words || "";
  note.classList.toggle("note--bad", Boolean(bad && words));
}

// The words of a map for a key Ledger Desk sent, or the fallback.
export function wordFor(map, key, fallback) {
  return typeof key === "string" && Object.prototype.hasOwnProperty.call(map, key) ? map[key] : fallback;
}

// A time Ledger Desk sent, in the reader's own words for dates.
export function when(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

// An ID made on this device for one request, so the same request sent twice is handled once.
export function newId() {
  return crypto.randomUUID().replace(/-/g, "");
}

// The word /api/v1/me gave this page for the person and company it was opened for. Sent with every
// request, so a page left open on one company never sends into another.
let openedFor = null;
export function openedAs(page) {
  openedFor = typeof page === "string" ? page : null;
}

export async function call(method, path, body) {
  const headers = { accept: "application/json" };
  if (openedFor) headers["x-ledger-desk-page"] = openedFor;
  const options = { method: method, credentials: "same-origin", headers: headers };
  if (body !== undefined) {
    headers["content-type"] = "application/json";
    options.body = JSON.stringify(body);
  }
  let response;
  try {
    response = await fetch(path, options);
  } catch (error) {
    // What was sent may have arrived, and only its answer been lost, so this never says "not sent".
    return { status: 0, ok: false, data: null, words: "Ledger Desk didn't answer: check your connection, then try again." };
  }
  const type = response.headers.get("content-type") || "";
  let data = null;
  let words = "";
  if (type.indexOf("application/json") !== -1) data = await response.json().catch(() => null);
  else if (type.indexOf("text/plain") !== -1) words = (await response.text().catch(() => "")).trim();
  // An answer cut off on its way says nothing certain: the caller asks again. Our reviewer's decision is
  // answered in plain words, with no data: that answer is whole.
  if (response.ok && data === null && words === "") return { status: 0, ok: false, data: null, words: "Ledger Desk's answer didn't arrive whole. Try again." };
  if (words === "" && data !== null && typeof data === "object") {
    if (typeof data.error === "string") words = data.error;
    else if (typeof data.message === "string") words = data.message;
  }
  return { status: response.status, ok: response.ok, data: data, words: words };
}

// Downloads a file as the page's own company: a plain link couldn't say which page asked.
export async function download(path, name) {
  let response;
  let file;
  try {
    response = await fetch(path, { credentials: "same-origin", headers: openedFor ? { "x-ledger-desk-page": openedFor } : {} });
    file = response.ok ? await response.blob() : null;
  } catch (error) {
    return "Not downloaded: check your connection, then try again.";
  }
  if (!file) {
    const data = await response.json().catch(() => null);
    return data && typeof data.error === "string" ? data.error : "Not downloaded. Try again.";
  }
  const address = URL.createObjectURL(file);
  const link = el("a", { href: address, download: name });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(address), 60000);
  return "";
}

// A box with a title and words, such as "This link has expired".
export function card(title, words, ...more) {
  return el("section", { class: "card" }, el("h1", { class: "card__title" }, title), words ? el("p", { class: "card__lead" }, words) : null, more);
}

// Something went wrong: what happened, and a way to try again.
export function problem(words, again) {
  return card("Something went wrong", words, el("div", { class: "btn-row" }, el("button", { class: "btn btn--main", type: "button", onclick: again }, "Try again")));
}

const CODE_WORDS = {
  INVALID_OTP: "That code isn't right. Check it and try again.",
  OTP_EXPIRED: "That code has expired. Ask for a new one.",
  TOO_MANY_ATTEMPTS: "That code was tried too many times. Ask for a new one.",
  INVITATION_REQUIRED: "Ask for an invitation: Ledger Desk is by invitation only.",
};

function codeNotSent(sent) {
  if (sent.status === 429) return "Too many codes asked for. Wait a few minutes, then try again.";
  if (sent.status === 503) return "Sign-in isn't set up here yet.";
  if (sent.status === 0) return sent.words;
  if (sent.status >= 500) return "Ledger Desk couldn't send a code now. Try again in a moment.";
  return "No code was sent to that address. Check it and try again.";
}

// The sign-in, in two parts: an email address, then the 6-digit code sent to it. Calls signedIn()
// once the session is set. Ledger Desk answers the same whether or not an address may sign in, so
// the page can't tell anyone who has an account.
export function signInForm(lead, signedIn) {
  const box = el("section", { class: "card", "aria-labelledby": "sign-in-title" });
  let email = "";
  askForAddress();
  return box;

  function askForAddress() {
    const input = el("input", { class: "input", id: "sign-in-email", type: "email", name: "email", autocomplete: "email", inputmode: "email", maxlength: 254, required: true });
    input.value = email;
    const note = el("p", { class: "note", role: "status" });
    const button = el("button", { class: "btn btn--main", type: "submit" }, "Send me a code");
    const form = el(
      "form",
      {
        class: "stack",
        novalidate: true,
        onsubmit: async (event) => {
          event.preventDefault();
          email = input.value.trim().toLowerCase();
          if (email === "" || !input.checkValidity()) return say(note, "Type the email address your invitation came to.", true);
          button.disabled = true;
          say(note, "Sending your code…");
          const sent = await call("POST", "/api/auth/email-otp/send-verification-otp", { email: email, type: "sign-in" });
          button.disabled = false;
          if (sent.ok) return askForCode();
          say(note, codeNotSent(sent), true);
        },
      },
      el("div", { class: "field" }, el("label", { class: "field__label", for: "sign-in-email" }, "Your email address"), input),
      button,
      note,
    );
    box.replaceChildren(el("h1", { class: "card__title", id: "sign-in-title" }, "Sign in"), el("p", { class: "card__lead" }, lead), form);
    if (box.isConnected) input.focus();
    else requestAnimationFrame(() => input.focus());
  }

  function askForCode() {
    const input = el("input", { class: "input input--code", id: "sign-in-code", type: "text", name: "code", inputmode: "numeric", autocomplete: "one-time-code", pattern: "[0-9]{6}", maxlength: 6, required: true });
    const note = el("p", { class: "note", role: "status" });
    const button = el("button", { class: "btn btn--main", type: "submit" }, "Sign in");
    const again = el(
      "button",
      {
        class: "btn btn--bare",
        type: "button",
        onclick: async () => {
          again.disabled = true;
          const sent = await call("POST", "/api/auth/email-otp/send-verification-otp", { email: email, type: "sign-in" });
          again.disabled = false;
          if (sent.ok) say(note, "A new code is on its way.");
          else say(note, codeNotSent(sent), true);
        },
      },
      "Send a new code",
    );
    const other = el("button", { class: "btn btn--bare", type: "button", onclick: askForAddress }, "Use another address");
    const form = el(
      "form",
      {
        class: "stack",
        novalidate: true,
        onsubmit: async (event) => {
          event.preventDefault();
          const code = input.value.replace(/\s+/g, "");
          if (!/^[0-9]{6}$/.test(code)) return say(note, "The code is 6 digits.", true);
          button.disabled = true;
          say(note, "Signing you in…");
          const signed = await call("POST", "/api/auth/sign-in/email-otp", { email: email, otp: code });
          button.disabled = false;
          if (signed.ok) return signedIn();
          const known = signed.data && typeof signed.data === "object" ? wordFor(CODE_WORDS, signed.data.code, "") : "";
          if (known) say(note, known, true);
          else if (signed.status === 429) say(note, "Too many tries. Wait a while, then try again.", true);
          // The code may have been used up by a sign-in whose answer was lost.
          else if (signed.status === 0) say(note, signed.words + " If the code no longer works, ask for a new one.", true);
          else if (signed.status >= 500) say(note, "Ledger Desk couldn't sign you in now. Try again in a moment.", true);
          else say(note, "That code didn't work. Check it, or ask for a new one.", true);
          input.select();
        },
      },
      el("div", { class: "field" }, el("label", { class: "field__label", for: "sign-in-code" }, "The 6-digit code"), input),
      button,
      note,
      el("div", { class: "btn-row" }, again, other),
    );
    box.replaceChildren(
      el("h1", { class: "card__title", id: "sign-in-title" }, "Enter your code"),
      el("p", { class: "card__lead" }, "If ", el("span", { class: "data" }, email), " may sign in, a 6-digit code is on its way to it. The code works for 5 minutes."),
      form,
    );
    input.focus();
  }
}

// Signs the person out, whatever happens next.
export async function signOut() {
  await call("POST", "/api/auth/sign-out", {});
}
`;
