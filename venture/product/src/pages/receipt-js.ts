// The receipt page's script, served at /app/receipt.js (spec.md, section 14). My co-founder's draft of
// 29 December 2026. Plain JavaScript for the browser, kept here as text, so it holds no backtick and no
// dollar-brace.
export const RECEIPT_JS = String.raw`// The page a receipt link opens, at /app/receipt.
// - The link is kept in this page's memory only: it leaves the address bar at once.
// - The link itself says which week and whose. Ledger Desk checks it again when the file arrives.
import { call, card, el, say, show, when } from "/app/common.js";

const main = document.getElementById("main");
const token = new URLSearchParams(location.search).get("token") || "";
if (location.search !== "") history.replaceState(null, "", location.pathname);
const link = claimsOf(token);
const FILE_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp", "application/pdf"];
const MOST_FILE_BYTES = 5 * 1024 * 1024;

start();

function claimsOf(value) {
  try {
    const part = value.split(".")[0].replace(/-/g, "+").replace(/_/g, "/");
    const claims = JSON.parse(atob(part + "====".slice(0, (4 - (part.length % 4)) % 4)));
    return claims && typeof claims === "object" ? claims : null;
  } catch (error) {
    return null;
  }
}

function start() {
  if (!link || typeof link.expires !== "number" || typeof link.week !== "string") return show(main, card("Open this page from your link", "Ask for a receipt link in Claude or ChatGPT, then open it here."));
  if (Date.now() >= link.expires) return show(main, card("This link has expired", "It worked for 15 minutes. Ask for a new one in Claude or ChatGPT."));
  form("");
}

function form(done) {
  const file = el("input", { class: "input", id: "receipt", type: "file", name: "receipt", accept: FILE_TYPES.join(","), required: true });
  const note = el("p", { class: "note", role: "status" }, done);
  const send = el("button", { class: "btn btn--main", type: "submit" }, "Send receipt");
  show(
    main,
    card(
      "Send a receipt",
      "It is kept with the records of week " + link.week + ". This link works until " + when(link.expires) + ". If our reviewer already has the week, a new receipt stops it from going back until a person looks at it.",
      el(
        "form",
        {
          class: "stack",
          novalidate: true,
          onsubmit: async (event) => {
            event.preventDefault();
            const chosen = file.files && file.files[0];
            if (!chosen) return say(note, "Choose a photo or PDF first.", true);
            if (FILE_TYPES.indexOf(chosen.type) === -1) return say(note, "Send a JPEG, PNG, GIF or WebP photo, or a PDF.", true);
            if (chosen.size > MOST_FILE_BYTES) return say(note, "That file is over 5 MB. Send a smaller photo.", true);
            send.disabled = true;
            say(note, "Sending your receipt…");
            const base64 = await read(chosen);
            const sent = base64 === null ? { status: 0, ok: false, data: null, words: "That file couldn't be read. Try another." } : await call("POST", "/api/v1/receipts", { token: token, fileName: (chosen.name || "receipt").slice(-255), base64: base64 });
            send.disabled = false;
            if (sent.status === 410) return show(main, card("This link has expired", sent.words));
            if (sent.ok && sent.data && sent.data.status === "added") return form(sent.data.duplicateOf ? "That receipt was already here. Nothing was added twice." : "Your receipt is kept. You can send another.");
            say(note, sent.data && sent.data.reason ? String(sent.data.reason) : sent.words || "Ledger Desk can't tell yet whether your receipt was kept. Send it again: the same file is kept once.", true);
          },
        },
        el("div", { class: "field" }, el("label", { class: "field__label", for: "receipt" }, "Photo or PDF of the receipt"), el("p", { class: "field__hint" }, "At most 5 MB."), file),
        send,
        note,
      ),
    ),
  );
}

function read(chosen) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      const url = String(reader.result);
      resolve(url.slice(url.indexOf(",") + 1));
    });
    reader.addEventListener("error", () => resolve(null));
    reader.readAsDataURL(chosen);
  });
}
`;
