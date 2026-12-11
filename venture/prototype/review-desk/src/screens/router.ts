// Which screen is showing. The address after the # says it, so every screen
// can be linked to and the page works from any static host:
//   #/            Start
//   #/desk/8      the review desk, on bank line 8
//   #/questions   every question, with the builder's page beside it
//   #/answer      the builder's own page (made for a phone)
//   #/sites  #/score  #/sheet  #/rules
export type RouteName = "start" | "desk" | "questions" | "answer" | "sites" | "score" | "sheet" | "rules";

export interface Route {
  name: RouteName;
  /** For the desk: the bank line's number. */
  line?: number;
}

const NAMES: RouteName[] = ["desk", "questions", "answer", "sites", "score", "sheet", "rules"];

export function parseRoute(hash: string): Route {
  const parts = hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  const name = NAMES.find((n) => n === parts[0]);
  if (!name) return { name: "start" };
  if (name === "desk") {
    const line = Number(parts[1]);
    return Number.isInteger(line) && line > 0 ? { name, line } : { name };
  }
  return { name };
}

export const routeHash = (route: Route): string => (route.name === "start" ? "#/" : route.name === "desk" && route.line ? `#/desk/${route.line}` : `#/${route.name}`);

export function go(route: Route): void {
  const hash = routeHash(route);
  if (location.hash === hash) window.dispatchEvent(new HashChangeEvent("hashchange"));
  else location.hash = hash;
}
