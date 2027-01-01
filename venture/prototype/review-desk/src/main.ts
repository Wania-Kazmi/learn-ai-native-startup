// Starts the page: loads the made-up sample week, then draws the screen the
// address asks for, again after every action. Nothing here talks to a server.
import "./screens/styles/tokens.css";
import "./screens/styles/base.css";
import "./screens/styles/components.css";
import "./screens/styles/app.css";
import { h } from "./screens/h.ts";
import { parseRoute, type Route } from "./screens/router.ts";
import { createStore } from "./screens/store.ts";
import type { Ctx } from "./screens/parts.ts";
import { renderAnswer } from "./screens/views/answer.ts";
import { deskKeys, renderDesk } from "./screens/views/desk.ts";
import { renderQuestions } from "./screens/views/questions.ts";
import { renderRules } from "./screens/views/rules.ts";
import { renderScore } from "./screens/views/score.ts";
import { renderSheet } from "./screens/views/sheet.ts";
import { renderSites } from "./screens/views/sites.ts";
import { renderStart } from "./screens/views/start.ts";
import { loadSampleWeek } from "./sample/week.ts";

const root = document.getElementById("app")!;
// "?fresh=1" in the address clears saved answers, for a clean demo.
const fresh = new URLSearchParams(location.search).has("fresh");
const store = createStore(loadSampleWeek(), { fresh });

const TITLES: Record<Route["name"], string> = {
  start: "Ledger Desk: the review desk",
  desk: "Check · Ledger Desk",
  questions: "Ask · Ledger Desk",
  answer: "Your questions · Ledger Desk",
  sites: "Sites · Ledger Desk",
  score: "Score · Ledger Desk",
  sheet: "Send · Ledger Desk",
  rules: "Rules · Ledger Desk",
};

function screen(ctx: Ctx): HTMLElement {
  switch (ctx.route.name) {
    case "start":
      return renderStart(ctx);
    case "desk":
      return renderDesk(ctx);
    case "questions":
      return renderQuestions(ctx);
    case "answer":
      return renderAnswer(ctx);
    case "sites":
      return renderSites(ctx);
    case "score":
      return renderScore(ctx);
    case "sheet":
      return renderSheet(ctx);
    case "rules":
      return renderRules(ctx);
  }
}

let lastRoute = "";

function render(): void {
  const route: Route = parseRoute(location.hash);
  const ctx: Ctx = { state: store.get(), store, route };
  const routeKey = `${route.name}/${route.line ?? ""}`;
  const sameScreen = routeKey === lastRoute;

  // Remember where the reader was: which element had focus and how far each pane was scrolled.
  const focusKey = (document.activeElement as HTMLElement | null)?.dataset?.focus;
  const scrolls = new Map<string, number>();
  for (const pane of root.querySelectorAll<HTMLElement>("[data-scroll]")) scrolls.set(pane.dataset.scroll!, pane.scrollTop);
  const pageScroll = window.scrollY;

  try {
    root.replaceChildren(screen(ctx));
  } catch (error) {
    // A screen that breaks says so in words, and the rest of the page still works.
    root.replaceChildren(h("main", { class: "page" }, h("p", { role: "alert" }, "This screen could not be drawn. Go back to the start page."), h("a", { href: "#/" }, "Go to the start page")));
    console.error(error);
  }
  document.title = TITLES[route.name];

  for (const pane of root.querySelectorAll<HTMLElement>("[data-scroll]")) {
    if (pane.dataset.scroll === "desk" && !sameScreen) continue; // a new payment starts at its top
    pane.scrollTop = scrolls.get(pane.dataset.scroll!) ?? 0;
  }
  if (sameScreen) window.scrollTo(0, pageScroll);
  else if (route.name !== "desk") window.scrollTo(0, 0);
  if (focusKey) root.querySelector<HTMLElement>(`[data-focus="${CSS.escape(focusKey)}"]`)?.focus({ preventScroll: true });
  lastRoute = routeKey;
}

store.subscribe((outside) => {
  // A change made in another window never wipes words that are being typed here. The page shows it once the form is closed.
  if (outside && root.querySelector("form.editor")) return;
  render();
});
window.addEventListener("hashchange", () => {
  store.setUi({ note: "", changed: [], editing: null, zoom: null, broken: null });
});
window.addEventListener("keydown", (event) => {
  const ctx: Ctx = { state: store.get(), store, route: parseRoute(location.hash) };
  if (event.key === "Escape" && ctx.state.ui.zoom) {
    store.setUi({ zoom: null });
    return;
  }
  if (ctx.route.name === "desk") deskKeys(ctx, event);
});
render();
