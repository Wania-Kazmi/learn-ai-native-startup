// The sample week's answers are kept in the browser. Two windows share that one list: the reviewer's desk and
// the builder's page, side by side. My co-founder's tests, from a second look on 31 December 2026: before the
// fix, each window saved its own list over the other's, and answers were lost with no word.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadSampleWeek } from "../src/sample/week.ts";
import { STORAGE_KEY, createStore, isLast, type NewAction, type Store } from "../src/screens/store.ts";
import type { Action, FieldName } from "../src/core/types.ts";

/** The one list the pretend browser keeps, for every window. */
let kept = new Map<string, string>();
let broken = false;

beforeEach(() => {
  kept = new Map();
  broken = false;
  const guard = (): void => {
    if (broken) throw new Error("This browser keeps nothing.");
  };
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => (guard(), kept.get(key) ?? null),
    setItem: (key: string, value: string) => void (guard(), kept.set(key, value)),
    removeItem: (key: string) => void (guard(), kept.delete(key)),
  });
});
afterEach(() => vi.unstubAllGlobals());

interface Win {
  store: Store;
  /** One entry for each time the page is told to draw again: true when another window caused it. */
  drawn: boolean[];
  /** The browser tells this window that another one changed the saved list. */
  hear(): void;
}

function openWindow(fresh = false): Win {
  let listener: ((event: StorageEvent) => void) | undefined;
  vi.stubGlobal("addEventListener", (type: string, hears: (event: StorageEvent) => void) => {
    if (type === "storage") listener = hears;
  });
  const store = createStore(loadSampleWeek(), { fresh });
  const drawn: boolean[] = [];
  store.subscribe((outside) => drawn.push(outside === true));
  return { store, drawn, hear: () => listener!({ key: STORAGE_KEY } as StorageEvent) };
}

const says = (questionId: string, choiceId: string): NewAction => ({ type: "answer", by: "builder", questionId, choiceId });
const accepts = (store: Store, lineId: string): NewAction => {
  const payment = store.get().result.payments.find((p) => p.line.id === lineId)!;
  const seen: Partial<Record<FieldName, string>> = {};
  for (const name of ["for", "site", "category"] as const) {
    const field = payment[name];
    if (field.state === "supported") seen[name] = field.text;
  }
  return { type: "accept", by: "reviewer", lineId, seen };
};
const savedList = (): Action[] => JSON.parse(kept.get(STORAGE_KEY) ?? "[]") as Action[];
const what = (list: Action[]): string[] => list.map((a) => `${a.seq} ${a.type === "answer" ? a.questionId : a.type}`);
const status = (store: Store, lineId: string): string => store.get().result.payments.find((p) => p.line.id === lineId)!.status;

describe("two windows on one saved list", () => {
  it("keep each other's work, even when neither has heard of the other's", () => {
    const desk = openWindow();
    const builder = openWindow();
    builder.store.dispatch(says("Q-L06-which_site", "site:house-3"));
    desk.store.dispatch(accepts(desk.store, "L01"));
    expect(what(savedList())).toEqual(["1 Q-L06-which_site", "2 accept"]);
    // The desk now shows the builder's answer too, so its spreadsheet holds it.
    expect(status(desk.store, "L06")).toBe("CHECKED");
    builder.store.dispatch(says("Q-L12-mixed_use", "work"));
    expect(what(savedList())).toEqual(["1 Q-L06-which_site", "2 accept", "3 Q-L12-mixed_use"]);
    expect(builder.store.get().result.payments[0]!.lookedAt).toBe(true);
  });

  it("show the other's work as soon as the browser says that the list changed", () => {
    const desk = openWindow();
    const builder = openWindow();
    builder.store.dispatch(says("Q-L06-which_site", "site:house-3"));
    expect(status(desk.store, "L06")).toBe("WAITING");
    desk.hear();
    expect(status(desk.store, "L06")).toBe("CHECKED");
    // The page is told that the change came from outside, so it can leave a half-typed form alone.
    expect(desk.drawn).toEqual([true]);
    expect(desk.store.get().ui.note).toBe("This week changed in another window. This page shows it now.");
    // Nothing new: nothing to draw.
    desk.hear();
    expect(desk.drawn).toEqual([true]);
  });

  // Undo is a button beside one answer, so it takes back that answer or nothing.
  it.each([
    ["before the window has heard of it", false],
    ["after it has, while a half-typed answer kept the page from being drawn again", true],
  ])("never take back what the other window did last: %s", (_, heard) => {
    const desk = openWindow();
    const builder = openWindow();
    builder.store.dispatch(says("Q-L06-which_site", "site:house-3"));
    const theirs = builder.store.get().actions.at(-1)!;
    desk.store.dispatch(accepts(desk.store, "L01"));
    if (heard) builder.hear();
    for (let press = 0; press < 2; press += 1) {
      builder.store.undo(theirs);
      expect(what(savedList())).toEqual(["1 Q-L06-which_site", "2 accept"]);
      expect(builder.store.get().ui.note).toBe("The week changed in another window. Nothing was taken back.");
    }
    expect(desk.store.get().result.payments[0]!.lookedAt).toBe(true);
  });

  it("take back their own last answer, also when both windows have it", () => {
    const desk = openWindow();
    const builder = openWindow();
    desk.store.dispatch(accepts(desk.store, "L01"));
    builder.store.dispatch(says("Q-L06-which_site", "site:house-3"));
    desk.hear();
    builder.store.undo(builder.store.get().actions.at(-1)!);
    expect(what(savedList())).toEqual(["1 accept"]);
    expect(builder.store.get().ui.note).toBe("Undone.");
  });

  // Numbers begin at 1 again after Start again, so a number alone says nothing about which action it was.
  it("never take a new action for an old one with the same number", () => {
    const { store } = openWindow();
    store.dispatch(says("Q-L06-which_site", "site:house-3"));
    const old = store.get().actions.at(-1)!;
    expect(isLast(store.get().actions, old)).toBe(true);
    store.startAgain();
    store.dispatch(accepts(store, "L01"));
    expect(store.get().actions.at(-1)!.seq).toBe(old.seq);
    // The card offers no Undo for it any more, and an Undo pressed all the same changes nothing.
    expect(isLast(store.get().actions, old)).toBe(false);
    store.undo(old);
    expect(what(savedList())).toEqual(["1 accept"]);
  });

  it("know the number an answer gets before it is sent, so its own Undo is offered for the right one", () => {
    const desk = openWindow();
    const builder = openWindow();
    desk.store.dispatch(accepts(desk.store, "L01"));
    expect(builder.store.nextSeq()).toBe(2);
    builder.store.dispatch(says("Q-L06-which_site", "site:house-3"));
    expect(builder.store.get().actions.at(-1)!.seq).toBe(2);
  });

  it("start again together", () => {
    const desk = openWindow();
    const builder = openWindow();
    builder.store.dispatch(says("Q-L06-which_site", "site:house-3"));
    desk.hear();
    desk.store.startAgain();
    expect(savedList()).toEqual([]);
    builder.hear();
    expect(builder.store.get().actions).toEqual([]);
    expect(status(builder.store, "L06")).toBe("WAITING");
  });

  it("never take in a list they can't read", () => {
    const desk = openWindow();
    desk.store.dispatch(says("Q-L06-which_site", "site:house-3"));
    kept.set(STORAGE_KEY, "{not a list");
    desk.hear();
    expect(what(desk.store.get().actions)).toEqual(["1 Q-L06-which_site"]);
    desk.store.dispatch(accepts(desk.store, "L01"));
    expect(what(savedList())).toEqual(["1 Q-L06-which_site", "2 accept"]);
  });
});

describe("a clean start (?fresh=1)", () => {
  it("clears the saved answers once, when the page starts, and never again", () => {
    openWindow().store.dispatch(says("Q-L12-mixed_use", "work"));
    const { store } = openWindow(true);
    expect(store.get().actions).toEqual([]);
    expect(kept.has(STORAGE_KEY)).toBe(false);
    store.dispatch(says("Q-L06-which_site", "site:house-3"));
    // The visitor opens a file of their own, then the sample week again.
    store.open("own", loadSampleWeek());
    expect(store.get().actions).toEqual([]);
    store.open("sample", loadSampleWeek());
    expect(what(store.get().actions)).toEqual(["1 Q-L06-which_site"]);
    expect(status(store, "L06")).toBe("CHECKED");
  });
});

describe("a visitor's own week", () => {
  it("is never written down, and another window's sample week never reaches it", () => {
    const own = openWindow();
    const other = openWindow();
    own.store.open("own", loadSampleWeek());
    own.store.dispatch(says("Q-L12-mixed_use", "work"));
    expect(savedList()).toEqual([]);
    other.store.dispatch(says("Q-L06-which_site", "site:house-3"));
    own.hear();
    expect(what(own.store.get().actions)).toEqual(["1 Q-L12-mixed_use"]);
    expect(own.store.get().mode).toBe("own");
    // Back on the sample week, what the other window saved is there.
    own.store.open("sample", loadSampleWeek());
    expect(what(own.store.get().actions)).toEqual(["1 Q-L06-which_site"]);
  });
});

describe("a browser that keeps nothing", () => {
  it("still holds the sample week's answers while the page is open, and says that they aren't saved", () => {
    broken = true;
    const { store } = openWindow();
    store.dispatch(says("Q-L06-which_site", "site:house-3"));
    expect(store.get().ui.note).toMatch(/^Your browser did not save your work\./);
    store.open("own", loadSampleWeek());
    store.open("sample", loadSampleWeek());
    expect(what(store.get().actions)).toEqual(["1 Q-L06-which_site"]);
  });
});

describe("saved answers that this version no longer takes", () => {
  it("are named when the week opens, never dropped without a word", () => {
    const week = loadSampleWeek();
    const base = { fingerprint: week.bank.fingerprint, by: "builder" as const };
    const list: Action[] = [
      { ...base, seq: 1, type: "answer", questionId: "Q-L06-which_site", choiceId: "site:house-3" },
      { ...base, seq: 2, type: "answer", questionId: "Q-L19-what_for", choiceId: "office_costs" },
    ];
    kept.set(STORAGE_KEY, JSON.stringify(list));
    const { store } = openWindow();
    expect(store.get().result.rejectedActions.map((r) => r.seq)).toEqual([2]);
    expect(store.get().ui.note).toBe("1 saved action was not applied. See the list on the Send page.");
    // It stays in the list: nothing is deleted behind anyone's back.
    store.dispatch(says("Q-L12-mixed_use", "work"));
    expect(what(savedList())).toEqual(["1 Q-L06-which_site", "2 Q-L19-what_for", "3 Q-L12-mixed_use"]);
  });
});
