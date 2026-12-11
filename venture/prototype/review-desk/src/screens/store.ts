// The one place the screens keep the week: the input, the list of actions and
// the result the core worked out from them. A screen never changes the result
// itself. It sends an action here; the store adds it to the list and asks the
// core for the whole result again.
import { runDesk } from "../core/desk.ts";
import type { Action, DeskResult, FieldName, WeekInput } from "../core/types.ts";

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

const STORAGE_KEY = "ledger-desk.sample-week.v1";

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
  /** Takes the last action back. */
  undo(): void;
  setUi(patch: Partial<Ui>): void;
  /** Clears every answer and mark on the week. */
  startAgain(): void;
  /** Opens a visitor's own week. It is kept in memory only. */
  open(mode: "sample" | "own", input: WeekInput): void;
  subscribe(listener: () => void): void;
}

export function createStore(sample: WeekInput, opts: { fresh: boolean }): Store {
  const listeners: (() => void)[] = [];
  const notify = (): void => listeners.forEach((listener) => listener());

  // The sample week's answers are kept in this browser, so a reload does not lose them.
  const saved = (): Action[] => {
    if (opts.fresh) return [];
    try {
      const text = localStorage.getItem(STORAGE_KEY);
      const list = text ? (JSON.parse(text) as Action[]) : [];
      return Array.isArray(list) ? list.filter((a) => a.fingerprint === sample.bank.fingerprint) : [];
    } catch {
      return [];
    }
  };
  const save = (): void => {
    if (state.mode !== "sample") return; // a visitor's own files are never written anywhere
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.actions));
    } catch {
      state.ui.note = "Your browser did not save your work. Keep this page open until you download the spreadsheet.";
    }
  };

  const firstActions = saved();
  let state: AppState = { mode: "sample", input: sample, actions: firstActions, result: runDesk(sample, firstActions), ui: freshUi() };
  if (opts.fresh) {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Nothing was saved, so there is nothing to clear.
    }
  }

  const apply = (actions: Action[], note: string): void => {
    const result = runDesk(state.input, actions);
    state = { ...state, actions, result, ui: { ...state.ui, note, changed: changedFields(state.result, result), editing: null } };
    save();
    notify();
  };

  return {
    get: () => state,
    dispatch(action, note = "") {
      const seq = state.actions.reduce((max, a) => Math.max(max, a.seq), 0) + 1;
      const full = { ...action, seq, fingerprint: state.input.bank.fingerprint } as Action;
      const result = runDesk(state.input, [...state.actions, full]);
      const refused = result.rejectedActions.find((r) => r.seq === seq);
      if (refused) {
        state = { ...state, ui: { ...state.ui, note: refused.why, changed: [] } };
        notify();
        return refused.why;
      }
      apply([...state.actions, full], note);
      return undefined;
    },
    undo() {
      if (state.actions.length > 0) apply(state.actions.slice(0, -1), "Undone.");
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
      const actions = mode === "sample" ? saved() : [];
      state = { mode, input, actions, result: runDesk(input, actions), ui: freshUi() };
      notify();
    },
    subscribe(listener) {
      listeners.push(listener);
    },
  };
}
