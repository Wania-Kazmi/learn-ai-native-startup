// Every shape the review desk passes around. SPEC.md says what each one means.
// Nothing here uses a browser type: the core runs in a test, a browser or a Worker.
import type { Day } from "./dates.ts";

/** Money as a whole number of the smallest unit: 85,000.00 is 8_500_000. */
export type Minor = number;

// ---------------------------------------------------------------- the bank export

export type Direction = "out" | "in";

export interface BankLine {
  /** "L01", "L02" and so on, by row. */
  id: string;
  /** 1 for the first bank line of the file. */
  row: number;
  date: Day;
  /** The bank's own words, exactly as exported. Never changed. */
  words: string;
  amountMinor: Minor;
  direction: Direction;
  /** The balance after this line, when the file has one. */
  balanceMinor?: Minor;
  /** An invoice or bill number found in the bank's words, such as "2231". */
  reference?: string;
  /** Things worth a look, such as "Looks the same as line 7". */
  notices: string[];
}

export interface ControlTotals {
  count: number;
  outMinor: Minor;
  inMinor: Minor;
  openingMinor?: Minor;
  closingMinor?: Minor;
}

export interface BankExport {
  fileName: string;
  /** The rows above the header, kept as text. */
  headings: string[];
  lines: BankLine[];
  /** Added up once at import. Nothing later changes them. */
  control: ControlTotals;
  /** Ties an action to this week: file name, count, money out, money in. */
  fingerprint: string;
}

export interface ImportProblem {
  /** The row of the file, counted from 1. 0 means the whole file. */
  row: number;
  field: "file" | "date" | "description" | "amount" | "balance";
  problem: string;
}

export type ImportResult = { ok: true; export: BankExport } | { ok: false; problems: ImportProblem[] };

// ---------------------------------------------------------------- readings

/**
 * How far one part of a reading can be trusted.
 * clear: read with no doubt. confirmed: a reviewer checked it against the photo.
 * unsure, unreadable: invisible to every rule. absent: the paper does not say.
 */
export type ReadState = "clear" | "confirmed" | "unsure" | "unreadable" | "absent";

export interface Read<T> {
  value: T | null;
  state: ReadState;
}

export type PaperKind = "goods" | "work" | "fee" | "hire" | "money_back" | "not_a_bill";

export interface ReceiptItem {
  text: string;
  amountMinor?: Minor;
}

export interface ReceiptReading {
  /** "R01", from the photo's file name. */
  id: string;
  /** The photo's file name, such as "R01.svg". */
  image: string;
  readBy: "typed" | "recorded-ai";
  /** The model that read it and the day, for a recorded reading. */
  model?: string;
  readOn?: Day;
  /** What the paper calls itself: "Invoice", "Cash memo", "Credit note". */
  title: Read<string>;
  kind: Read<PaperKind>;
  supplier: Read<string>;
  number: Read<string>;
  date: Read<Day>;
  totalMinor: Read<Minor>;
  /** An amount the paper says was paid before, such as a cash advance. */
  paidBeforeMinor: Read<Minor>;
  /** The amount the paper says is still to pay. */
  balanceMinor: Read<Minor>;
  /** The paper is marked as paid in cash. */
  paidInCash: Read<boolean>;
  /** On a credit note: the number of the invoice it refunds. */
  againstNumber: Read<string>;
  /** Each site phrase as written, such as "Deliver to: Plot 14". */
  sites: Read<string[]>;
  items: Read<ReceiptItem[]>;
  /** What could not be read, in words, for the person looking at the photo. */
  unreadableNotes: string[];
}

export type Role = "owner" | "site_supervisor" | "office" | "supplier" | "labour_contractor" | "client" | "other";

export interface Message {
  /** "M01" and so on, in the order of the chat export. */
  id: string;
  date: Day;
  /** "16:20" */
  time: string;
  sender: string;
  role: Role;
  text: string;
  /** The receipt whose photo this message was sent with. */
  captionOf?: string;
}

/** A photo sent in the chat: who sent which receipt, and when. */
export interface PhotoSend {
  receiptId: string;
  date: Day;
  time: string;
  sender: string;
  role: Role;
}

export type MessageKind = "fact" | "plan" | "request" | "promise" | "noise";

export interface MessageFact {
  kind: "amount" | "payee" | "reference" | "site" | "what";
  /** Words found letter for letter in the message. */
  quote: string;
}

export interface MessageReading {
  messageId: string;
  readBy: "typed" | "recorded-ai";
  kind: MessageKind;
  facts: MessageFact[];
}

// ---------------------------------------------------------------- the builder's setup

export interface Site {
  id: string;
  name: string;
  /** Every name people use for it, the main name included: "House 3", "Plot 14". */
  names: string[];
}

export interface Category {
  code: string;
  name: string;
  use: string;
}

export interface Profile {
  builderId: string;
  builderName: string;
  sites: Site[];
  categories: Category[];
  /** Each sender in the chat export, mapped to a role once. An unmapped sender is "other". */
  senders: Record<string, Role>;
}

export interface WeekInput {
  profile: Profile;
  /** Shown as written, for example "Mon 23 to Sun 29 Nov 2026". */
  weekLabel: string;
  bank: BankExport;
  receipts: ReceiptReading[];
  messages: Message[];
  photoSends: PhotoSend[];
  messageReadings: MessageReading[];
}

// ---------------------------------------------------------------- fields

export type FieldName = "for" | "site" | "category";

export type SiteValue =
  | { kind: "site"; siteId: string }
  | { kind: "office" }
  | { kind: "not_a_site_cost" }
  /** siteIds is empty when the builder said "more than one site" without naming them. */
  | { kind: "shared"; siteIds: string[] };

export type CategoryValue = { kind: "code"; code: string } | { kind: "none" };

export type FieldValue = string | SiteValue | CategoryValue;

/** One piece of evidence, with the exact words it shows. */
export type Evidence =
  | { kind: "receipt"; receiptId: string; quote: string }
  | { kind: "message"; messageId: string; quote: string }
  | { kind: "bank"; lineId: string; quote: string }
  | { kind: "answer"; seq: number; questionId: string; quote: string }
  | { kind: "reviewer"; seq: number; quote: string }
  | { kind: "follows"; lineId: string; field: "site" | "category" };

/** What a field rests on, in one word, for the builder and the accountant. */
export type Basis = "paper" | "message" | "bank" | "answer" | "reviewer";

export interface Supported<V> {
  state: "supported";
  value: V;
  /** The value in words: "House 3", "5010 Materials: cement and steel". */
  text: string;
  /** The rules that fired, such as "SITE-R". */
  ruleIds: string[];
  /** True when a rule it rests on has not been checked by an accountant. */
  draft: boolean;
  evidence: Evidence[];
  why: string;
  by: "desk" | "builder" | "reviewer";
  basis: Basis;
  /** A person accepted this value. */
  accepted: boolean;
  /** Set when a reviewer changed it: the value it had before. */
  was?: string;
  /** Evidence that says something else, when an answer or a correction stands against it. */
  differsFrom?: Evidence[];
}

export interface Asked {
  state: "question";
  /** The open question that settles this field. */
  questionId: string;
}

export type Field<V> = Supported<V> | Asked;

// ---------------------------------------------------------------- payments

export type LineKind = "ordinary" | "cash_withdrawal" | "owner_transfer" | "refund" | "client_money";

/** One check between a paper and a bank line, in words. */
export interface FitCheck {
  what: "name" | "date" | "amount" | "reference" | "cash" | "linked";
  passed: boolean;
  /** "The name is the same." "The total is 90.00 more than the bank line." */
  words: string;
}

export interface NearPaper {
  receiptId: string;
  checks: FitCheck[];
}

/** The strongest thing a payment rests on. */
export type BasisClass = "paper" | "message" | "bank" | "answer" | "nothing";

export interface Payment {
  line: BankLine;
  kind: LineKind;
  /** Papers linked to this line. */
  receiptIds: string[];
  linkedBy?: "desk" | "builder" | "reviewer";
  /** Messages tied to this line. */
  messageIds: string[];
  /** Papers that look close and are not linked. */
  nearPapers: NearPaper[];
  for: Field<string>;
  site: Field<SiteValue>;
  category: Field<CategoryValue>;
  /** CHECKED when all three fields are supported. */
  status: "CHECKED" | "WAITING";
  /** A person accepted every supported field. */
  lookedAt: boolean;
  basisClass: BasisClass;
  notices: string[];
  accountantNotes: string[];
}

// ---------------------------------------------------------------- questions

export type QuestionKind =
  | "what_for"
  | "which_site"
  | "which_category"
  | "which_paper"
  | "confirm_paper"
  | "cash_for_bill"
  | "cash_use"
  | "owner_transfer"
  | "mixed_use"
  | "client_money"
  | "refund_for"
  | "evidence_conflict"
  | "reviewer_decides";

export interface Choice {
  id: string;
  label: string;
  /** The builder types a few words. */
  needsText?: boolean;
}

export interface FieldRef {
  lineId: string;
  field: FieldName;
}

export interface Question {
  /** Stable for the week: "Q-L08-what_for". */
  id: string;
  /** Given when the question is first asked, 1, 2, 3 in the bank's order, and never changed: a builder may answer by number. */
  number: number;
  kind: QuestionKind;
  /** For a question about something that can be personal: what it is about. */
  topic?: "fuel" | "transport" | "phone";
  askWho: "builder" | "reviewer";
  lineId: string;
  /** Papers the question is about. */
  receiptIds: string[];
  /** The fields an answer can fill. */
  settles: FieldRef[];
  /** True when the answer decides whether a paper is linked. */
  settlesLink: boolean;
  text: string;
  why: string;
  /** What the desk already has, one plain sentence each. */
  known: string[];
  choices: Choice[];
  state: "open" | "answered" | "not_sure";
  /** takenBack: our reviewer reopened the payment, so this answer no longer counts. Its words stay on the list. */
  answer?: { seq: number; choiceId: string; label: string; text?: string; by: "builder" | "reviewer"; takenBack?: true };
}

// ---------------------------------------------------------------- actions

interface ActionBase {
  /** 1, 2, 3: the order the actions happened in. */
  seq: number;
  /** The week this action belongs to. */
  fingerprint: string;
  by: "builder" | "reviewer";
}

export type Action = ActionBase &
  (
    | { type: "answer"; questionId: string; choiceId: string; text?: string }
    /** seen: the value texts the reviewer saw. The acceptance holds only while they stay the same. */
    | { type: "accept"; lineId: string; seen: Partial<Record<FieldName, string>> }
    | { type: "correct"; lineId: string; field: FieldName; value: FieldValue; basis: CorrectionBasis }
    /** Turn a filled field back into a question for the builder. */
    | { type: "ask"; lineId: string; field: FieldName }
    /** Undo every reviewer mark on the field, and take back the whole answer it rests on. */
    | { type: "reopen"; lineId: string; field: FieldName }
    | { type: "link"; lineId: string; receiptId: string }
    /** From the one payment it names. Without a line, as in a list saved before 31 December 2026: from every payment. */
    | { type: "unlink"; receiptId: string; lineId?: string }
    | { type: "set_aside"; evidenceId: string }
    | { type: "put_back"; evidenceId: string }
    | { type: "fix_reading"; receiptId: string; changes: ReadingChanges }
  );

export type CorrectionBasis = { evidenceId: string } | { toldByBuilder: true };

/** The parts of a reading a reviewer may confirm or retype while looking at the photo. */
export interface ReadingChanges {
  supplier?: string;
  number?: string;
  date?: Day;
  totalMinor?: Minor;
  sites?: string[];
}

export interface RejectedAction {
  seq: number;
  why: string;
}

// ---------------------------------------------------------------- the result

export interface UnusedReceipt {
  receiptId: string;
  /** Why it backs no bank line: "Marked as paid in cash." */
  why: string;
}

export interface UnusedMessage {
  messageId: string;
  why: string;
}

export interface MoneyGroup {
  /** A site id, or "shared", "office", "not_a_site_cost", "unknown". */
  key: string;
  label: string;
  outMinor: Minor;
  inMinor: Minor;
  /** Money out by category code, with "none" and "unknown". */
  outByCategory: Record<string, Minor>;
  lineIds: string[];
}

export interface BasisGroup {
  key: BasisClass;
  label: string;
  outMinor: Minor;
  lineIds: string[];
}

export interface SiteSummary {
  groups: MoneyGroup[];
  /** Money out by what it rests on. Adds up to money out. */
  byBasis: BasisGroup[];
  outMinor: Minor;
  inMinor: Minor;
}

export interface CheckResult {
  id: string;
  /** What the check proves, in plain words. */
  title: string;
  passed: boolean;
  /** What was found: "20 of 20 lines", or what is wrong. */
  detail: string;
}

export interface DeskCounts {
  lines: number;
  checked: number;
  waiting: number;
  lookedAt: number;
  fieldsSupported: number;
  fieldsAsked: number;
  questionsOpen: number;
  questionsAnswered: number;
  paymentsWithQuestions: number;
  answers: number;
  reviewerActions: number;
}

export interface DeskResult {
  payments: Payment[];
  questions: Question[];
  /** A second photo of a paper, and the paper it repeats. */
  secondPhotos: { receiptId: string; sameAs: string }[];
  unusedReceipts: UnusedReceipt[];
  unusedMessages: UnusedMessage[];
  setAside: string[];
  rejectedActions: RejectedAction[];
  siteSummary: SiteSummary;
  checks: CheckResult[];
  counts: DeskCounts;
}

// ---------------------------------------------------------------- the score

export type ExpectedField =
  /** mustMention: for "What for", words the text must hold. rests: the kinds of evidence it must rest on. */
  | { expect: "value"; value?: SiteValue | CategoryValue; mustMention?: string[]; rests: Evidence["kind"][] }
  | { expect: "ask" };

export interface ExpectedLine {
  lineId: string;
  for: ExpectedField;
  site: ExpectedField;
  category: ExpectedField;
}

export type ScoreBox = "right" | "guessed" | "wrong" | "asked_more" | "asked_right";

export interface ScoreCell {
  lineId: string;
  field: FieldName;
  box: ScoreBox;
  note: string;
}

export interface Score {
  cells: ScoreCell[];
  right: number;
  guessed: number;
  wrong: number;
  askedMore: number;
  askedRight: number;
  questions: number;
  paymentsWithQuestions: number;
}
