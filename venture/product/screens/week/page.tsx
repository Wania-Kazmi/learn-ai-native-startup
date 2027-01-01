// The same week's screen on our reviewer's page at /review (docs/screens.md), above its approve or reject
// form, with what the approval rests on besides. It only shows: the page's own script asks for the week and
// sends the decision. My co-founder's draft of 30 December 2026.
import { createRoot } from "react-dom/client";
import type { ForReviewer, WeekData } from "../../src/screens/data";
import { WeekScreen } from "./WeekScreen";

const nothing = async () => ({ ok: false as const, words: "" });

export function showWeek(place: HTMLElement, data: WeekData & { review?: ForReviewer }): void {
	createRoot(place).render(<WeekScreen heading="h2" data={{ ...data, canAnswer: false, canReview: false }} actions={{ save: nothing, send: nothing }} review={data.review} />);
}
