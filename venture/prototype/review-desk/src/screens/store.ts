// The one place the screens keep the week: the input, the list of actions and
// the result the core worked out from them. A screen never changes the result
// itself. It sends an action here; the store adds it to the list and asks the
// core for the whole result again.
import { runDesk } from "../core/desk.ts";
import type { Action, DeskResult, FieldName, WeekInput } from "../core/types.ts";
import { WORDS, savedNotApplied } from "./words.ts";

/** An action as a screen writes it: the store adds its number and the week's fingerprint. */
export type NewAction = Action extends infer A ? (A extends Action ? Omit<A, "seq" | "fingerprint"> : never) : never;

export interface Ui {
  /** A sentence about the last thing that happened, read out to screen readers too. */
  note: string;
  /** Fields the last action changed, as "L08.site", so the screen can show the change. */
  changed: string[];
  /** The desk's list: which lines are shown. A filter never changes the spreadsheet. */
  filter: "all" | "waiting" | "to_look_at";
  /** Start: the one-payment example with its paper taken away. */
  exampleOff: boolean;
  /** The builder's page: which payment card is showing. */
  card: number;
  /** A photo opened large, by receipt id. */
  zoom: string | null;
  /** A field being corrected, as "L08.site". */
  editing: string | null;
  /** Send: one thing broken on a copy, to show the stop bar. */
  broken: string | null;
  /** Every paper and message taken away, to show what the desk does without them. */
  papersAway: boolean;
  /** The list of keys is open. */
  keysOpen: boolean;
}

export interface AppState {
  mode: "sample" | "own";
  input: WeekInput;
  actions: Action[];
  result: DeskResult;
  ui: Ui;
}

/** Where the browser keeps the sample week's answers. Every window of this page shares the one list. */
export const STORAGE_KEY = "ledger-desk.sample-week.v1";

const freshUi = (): Ui => ({ note: "", changed: [], filter: "all", exampleOff: false, card: 0, zoom: null, editing: null, broken: null, papersAway: false, keysOpen: false });

function changedFields(before: DeskResult, after: DeskResult): string[] {
  const changed: string[] = [];
  for (const now of after.payments) {
    const was = before.payments.find((p) => p.line.id === now.line.id);
    for (const name of ["for", "site", "category"] as FieldName[]) {
      const a = was?.[name];
      const b = now[name];
      const textOf = (f: typeof b | undefined): string => (!f ? "" : f.state === "supported" ? `v:${f.text}` : "q");
      if (textOf(a) !== textOf(b)) changed.push(`${now.line.id}.${name}`);
    }
  }
  return changed;
}

export interface Store {
  get(): AppState;
  /** Sends an action. Returns the reason when the core refuses it, and nothing when it is applied. */
  dispatch(action: NewAction, note?: string): string | undefined;
  /** The number the next action gets. */
  nextSeq(): number;
  /** An action as the list will hold it, with its number and the week. Ask for it just before the action is sent. */
  numbered(action: NewAction): Action;
  /** Takes this action back, if it is still the week's last one. When something came after it, from this window or another, nothing changes. */
  undo(action: Action): void;
  setUi(patch: Partial<Ui>): void;
  /** Clears every answer and mark on the week. */
  startAgain(): void;
  /** Opens a visitor's own week. It is kept in memory only. */
  open(mode: "sample" | "own", input: WeekInput): void;
  /** outside: the change came from another window, not from this one. */
  subscribe(listener: (outside: boolean) => void): void;
}

/** True while this very action is the last one of the list. The number alone doesn't say so: after "Start again" the numbers begin at 1 once more. */
export const isLast = (actions: Action[], action: Action): boolean => JSON.stringify(actions.at(-1)) === JSON.stringify(action);

export function createStore(sample: WeekInput, opts: { fresh: boolean }): Store {
  // The sample week's answers are kept in this browser, so a reload does not lose them. Two windows share the one
  // list, so each takes in what the other saved before it adds anything of its own.
  let list: Action[] = [];
  /** The saved text as this window last read or wrote it. */
  let seen: string | null = null;
  /** What the browser keeps now, or nothing when it refuses or the text is not a list. */
  const read = (): { text: string | null; actions: Action[] } | undefined => {
    try {
      const text = localStorage.getItem(STORAGE_KEY);
      const saved: unknown = text ? JSON.parse(text) : [];
      return Array.isArray(saved) ? { text, actions: (saved as Action[]).filter((a) => a.fingerprint === sample.bank.fingerprint) } : undefined;
    } catch {
      return undefined;
    }
  };
  /** Takes in the saved list when another window changed it. */
  const readAgain = (): boolean => {
    const now = read();
    if (!now || now.text === seen) return false;
    seen = now.text;
    list = now.actions;
    return true;
  };
  /** Says so in words when an action of a saved list no longer applies. It stays in the list. */
  const openingNote = (result: DeskResult): string => (result.rejectedActions.length > 0 ? savedNotApplied(result.rejectedActions.length) : "");

  if (opts.fresh) {
    // A clean start clears the saved answers once, here. What is answered after it is kept like anything else.
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Nothing was saved, so there is nothing to clear.
    }
  }
  readAgain();
  const first = runDesk(sample, list);
  let state: AppState = { mode: "sample", input: sample, actions: list, result: first, ui: { ...freshUi(), note: openingNote(first) } };

  const listeners: ((outside: boolean) => void)[] = [];
  /** The result the page drew last, so that what another window changed is shown as a change too. */
  let drawn = first;
  const notify = (outside = false): void => {
    drawn = state.result;
    listeners.forEach((listener) => listener(outside));
  };
  const save = (): void => {
    if (state.mode !== "sample") return; // a visitor's own files are never written anywhere
    list = state.actions;
    const text = JSON.stringify(list);
    try {
      localStorage.setItem(STORAGE_KEY, text);
      seen = text;
    } catch {
      state.ui.note = "Your browser did not save your work. Keep this page open until you download the spreadsheet.";
    }
  };
  /** Brings the open week up to date with what another window saved. True when that changed it. */
  const catchUp = (): boolean => {
    if (state.mode !== "sample" || !readAgain()) return false;
    state = { ...state, actions: list, result: runDesk(state.input, list) };
    return true;
  };
  globalThis.addEventListener?.("storage", (event) => {
    if ((event.key !== null && event.key !== STORAGE_KEY) || !catchUp()) return;
    state = { ...state, ui: { ...state.ui, note: WORDS.windows.changed, changed: changedFields(drawn, state.result) } };
    notify(true);
  });

  const apply = (actions: Action[], note: string): void => {
    const result = runDesk(state.input, actions);
    state = { ...state, actions, result, ui: { ...state.ui, note, changed: changedFields(drawn, result), editing: null } };
    save();
    notify();
  };
  const nextSeq = (): number => {
    catchUp();
    return state.actions.reduce((max, a) => Math.max(max, a.seq), 0) + 1;
  };
  const numbered = (action: NewAction): Action => ({ ...action, seq: nextSeq(), fingerprint: state.input.bank.fingerprint }) as Action;

  return {
    get: () => state,
    nextSeq,
    numbered,
    dispatch(action, note = "") {
      const full = numbered(action);
      const result = runDesk(state.input, [...state.actions, full]);
      const refused = result.rejectedActions.find((r) => r.seq === full.seq);
      if (refused) {
        state = { ...state, ui: { ...state.ui, note: refused.why, changed: [] } };
        notify();
        return refused.why;
      }
      apply([...state.actions, full], note);
      return undefined;
    },
    undo(action) {
      catchUp();
      if (isLast(state.actions, action)) apply(state.actions.slice(0, -1), "Undone.");
      else {
        state = { ...state, ui: { ...state.ui, note: WORDS.windows.notUndone, changed: changedFields(drawn, state.result) } };
        notify();
      }
    },
    setUi(patch) {
      state = { ...state, ui: { ...state.ui, ...patch } };
      notify();
    },
    startAgain() {
      state = { ...state, ui: { ...freshUi(), note: "Started again. Every answer and mark on this week is cleared." } };
      apply([], state.ui.note);
    },
    open(mode, input) {
      if (mode === "sample") readAgain();
      const actions = mode === "sample" ? list : [];
      const result = runDesk(input, actions);
      state = { mode, input, actions, result, ui: { ...freshUi(), note: openingNote(result) } };
      notify();
    },
    subscribe(listener) {
      listeners.push(listener);
    },
  };
}
