// The rule book as data. SPEC.md section 8.
//
// Every table here that touches a category is a DRAFT by an AI. No accountant
// has checked it. The desk shows "draft" wherever a field rests on one of these
// rows, and the rule-book page lists them so an accountant can mark them one by one.
// Because the rules are data, an accountant's change is a change to a table,
// not to the code that reads it.
import { hasPhrase, tokens } from "./text.ts";
import type { BankLine, CategoryValue, Choice, Direction, Evidence, LineKind, PaperKind, SiteValue } from "./types.ts";

export const DATE_WINDOW_DAYS = 3;
export const FAR_DAYS = 31;

// ---------------------------------------------------------------- every rule, in plain words

export interface Rule {
  id: string;
  field: "What for" | "Site" | "Category";
  words: string;
  /** The kinds of evidence a field resting on this rule may show. */
  allows: Evidence["kind"][];
  /**
   * True for a bookkeeping rule until a qualified accountant confirms it in writing, which only the founder records.
   * False only for a rule the desk doesn't count as a bookkeeping rule (the rules page shows "Not a bookkeeping rule").
   * False never means an accountant checked it: no accountant has confirmed any rule here. Claude never changes this flag.
   */
  draft: boolean;
}

export const RULES: Rule[] = [
  { id: "FOR-R", field: "What for", words: "A linked paper lists what was bought.", allows: ["receipt"], draft: false },
  { id: "FOR-M", field: "What for", words: "A tied message from the builder's side says what was bought.", allows: ["message"], draft: false },
  { id: "FOR-B", field: "What for", words: "The bank's own words state the purpose (a fixed list of phrases).", allows: ["bank"], draft: true },
  { id: "FOR-A", field: "What for", words: "The builder answered.", allows: ["answer", "receipt"], draft: false },
  { id: "FOR-V", field: "What for", words: "A reviewer corrected it and named what shows it.", allows: ["reviewer", "receipt", "message", "bank"], draft: false },
  { id: "SITE-B", field: "Site", words: "The bank's own words name one of the builder's sites.", allows: ["bank"], draft: false },
  { id: "SITE-R", field: "Site", words: "A linked paper names one site.", allows: ["receipt"], draft: true },
  { id: "SITE-M", field: "Site", words: "A tied message from the builder's side, about something that happened, names one site.", allows: ["message"], draft: true },
  { id: "SITE-S", field: "Site", words: "A linked paper names two or more sites: shared between them, never split by the desk.", allows: ["receipt", "message", "bank"], draft: true },
  { id: "SITE-N", field: "Site", words: "The bank's words say office rent.", allows: ["bank"], draft: true },
  { id: "SITE-F", field: "Site", words: "A refund takes the site of the purchase it refunds.", allows: ["follows", "answer"], draft: true },
  { id: "SITE-A", field: "Site", words: "The builder answered.", allows: ["answer", "receipt"], draft: false },
  { id: "SITE-V", field: "Site", words: "A reviewer corrected it and named what shows it.", allows: ["reviewer", "receipt", "message", "bank"], draft: false },
  { id: "CAT-I", field: "Category", words: "Every item on a linked paper belongs to the same category in the builder's list.", allows: ["receipt"], draft: true },
  { id: "CAT-B", field: "Category", words: "The bank's own words state the purpose (a fixed list of phrases).", allows: ["bank"], draft: true },
  { id: "CAT-F", field: "Category", words: "A refund takes the category of the purchase it refunds.", allows: ["follows", "answer"], draft: true },
  { id: "CAT-A", field: "Category", words: "The builder chose from a fixed list of answers.", allows: ["answer", "receipt"], draft: true },
  { id: "CAT-V", field: "Category", words: "A reviewer corrected it and named what shows it.", allows: ["reviewer", "receipt", "message", "bank"], draft: false },
];

export const ruleById = (id: string): Rule | undefined => RULES.find((rule) => rule.id === id);

// ---------------------------------------------------------------- 8.1 bank-words rows

export interface BankWordRow {
  id: string;
  /** Any one of these phrases, as whole tokens side by side. */
  phrases: string[];
  direction: Direction;
  kind: LineKind;
  /** What for, when the bank's words state it. */
  forText?: string;
  /** Office, for office rent. */
  site?: SiteValue;
  category?: string;
  /** A phone bill: the desk asks whose phone before it sets a site or a category. */
  personal?: "phone";
}

export const BANK_WORD_ROWS: BankWordRow[] = [
  { id: "BW1", phrases: ["OFFICE RENT"], direction: "out", kind: "ordinary", forText: "Office rent", site: { kind: "office" }, category: "6020" },
  { id: "BW2", phrases: ["MOBILE BILL", "PHONE BILL"], direction: "out", kind: "ordinary", forText: "Phone bill", personal: "phone" },
  {
    id: "BW3",
    phrases: ["APPROVAL FEE", "MAP FEE", "INSPECTION FEE", "CONNECTION FEE"],
    direction: "out",
    kind: "ordinary",
    forText: "A permit or official fee",
    category: "5060",
  },
  { id: "BW4", phrases: ["DEPOSIT FROM CLIENT"], direction: "in", kind: "ordinary", forText: "A client's deposit", category: "2010" },
  { id: "BW5", phrases: ["CLIENT PAYMENT", "INSTALMENT"], direction: "in", kind: "client_money", forText: "A client's payment" },
  { id: "BW6", phrases: ["ADVANCE TO"], direction: "out", kind: "ordinary", forText: "Money paid to a contractor before the work", category: "1210" },
  {
    id: "BW7",
    phrases: ["CREW CONTRACTOR", "LABOUR CONTRACTOR"],
    direction: "out",
    kind: "ordinary",
    forText: "Payment to a labour contractor's crew",
    category: "5030",
  },
  { id: "BW8", phrases: ["TRANSFER TO OWNER"], direction: "out", kind: "owner_transfer" },
  { id: "BW9", phrases: ["CASH WITHDRAWAL", "ATM"], direction: "out", kind: "cash_withdrawal" },
  { id: "BW10", phrases: ["REFUND"], direction: "in", kind: "refund", forText: "Money back from a supplier" },
];

/** A row that matched a bank line, with the phrase that matched. */
export type MatchedRow = BankWordRow & { matched: string };

/** The first row whose phrase is in the bank's words and whose direction fits. A payee's name is never a row. */
export function matchBankWords(line: Pick<BankLine, "words" | "direction">): MatchedRow | undefined {
  const list = tokens(line.words);
  for (const row of BANK_WORD_ROWS) {
    if (row.direction !== line.direction) continue;
    for (const phrase of row.phrases) {
      if (hasPhrase(list, tokens(phrase))) return { ...row, matched: phrase };
    }
  }
  return undefined;
}

// ---------------------------------------------------------------- 8.2 the item table

export interface ItemRow {
  code: string;
  kinds: PaperKind[];
  /** An item maps here when its name part ends with one of these. */
  phrases: string[];
}

export const ITEM_TABLE: ItemRow[] = [
  { code: "5010", kinds: ["goods"], phrases: ["cement", "steel bar", "binding wire"] },
  { code: "5020", kinds: ["goods"], phrases: ["brick", "block", "sand", "gravel", "crush"] },
  { code: "5030", kinds: ["work"], phrases: ["crew labour"] },
  { code: "5040", kinds: ["work"], phrases: ["wiring", "electrical work", "plumbing", "plumbing work", "tile fixing"] },
  { code: "5050", kinds: ["hire"], phrases: ["mixer hire", "scaffolding hire", "shuttering hire"] },
  { code: "5060", kinds: ["fee"], phrases: ["approval fee", "map fee", "inspection fee", "connection fee"] },
  { code: "6010", kinds: ["goods"], phrases: ["nail"] },
  { code: "6020", kinds: ["goods"], phrases: ["stationery"] },
];

/** Things that can be for work or for the owner. The desk asks instead of choosing a category. */
export const PERSONAL_WORDS: { topic: "fuel" | "transport"; phrases: string[] }[] = [
  { topic: "fuel", phrases: ["fuel", "diesel", "petrol"] },
  { topic: "transport", phrases: ["transport"] },
];

// "Bricks" and "Brick" are the same word here. "Glass" keeps its S.
const singular = (token: string): string => (token.length > 3 && token.endsWith("S") && !token.endsWith("SS") ? token.slice(0, -1) : token);

/** An item's name: its text before the first comma, colon or digit. "Steel bar 1/2 inch, 380 kg" gives STEEL BAR. */
export function itemNameTokens(itemText: string): string[] {
  const cut = itemText.search(/[,:0-9]/);
  return tokens(cut < 0 ? itemText : itemText.slice(0, cut)).map(singular);
}

const endsWith = (list: string[], phrase: string[]): boolean =>
  phrase.length > 0 && phrase.length <= list.length && phrase.every((token, i) => list[list.length - phrase.length + i] === token);

/**
 * Which category an item belongs to, by the builder's own list. Returns nothing
 * when no phrase fits, when two categories fit, or when the item can be personal.
 * "Stainless steel sink" and "Sand paper" return nothing, so the desk asks.
 */
export function categoryOfItem(itemText: string, kind: PaperKind): { code?: string; phrase?: string; personal?: "fuel" | "transport" } {
  const name = itemNameTokens(itemText);
  for (const group of PERSONAL_WORDS) {
    for (const phrase of group.phrases) {
      if (endsWith(name, tokens(phrase).map(singular))) return { personal: group.topic };
    }
  }
  const hits: { code: string; phrase: string }[] = [];
  for (const row of ITEM_TABLE) {
    if (!row.kinds.includes(kind)) continue;
    const phrase = row.phrases.find((p) => endsWith(name, tokens(p).map(singular)));
    if (phrase) hits.push({ code: row.code, phrase });
  }
  return hits.length === 1 ? { code: hits[0]!.code, phrase: hits[0]!.phrase } : {};
}

// ---------------------------------------------------------------- 8.7 the answers and what each one does

/** What one answer does to a line. Anything it leaves out stays as it was. */
export interface AnswerEffect {
  /** The words for "What for". "typed" means the words the builder typed. */
  forText?: string | "typed";
  site?: SiteValue;
  category?: CategoryValue;
  /** A note for the accountant. */
  note?: string;
  /** Fields a person must decide, with the reason shown to the reviewer. */
  toReviewer?: { fields: ("site" | "category")[]; reason: string };
  /** The line is a refund from now on: the desk asks which purchase it was for. */
  becomesRefund?: boolean;
  /** Money in that came from a client. Any other answer about money in says that it did not. */
  fromClient?: boolean;
}

export interface AnswerChoice extends Choice {
  effect: AnswerEffect;
}

const code = (c: string): CategoryValue => ({ kind: "code", code: c });
const NONE: CategoryValue = { kind: "none" };
const NOT_A_SITE_COST: SiteValue = { kind: "not_a_site_cost" };
const OFFICE: SiteValue = { kind: "office" };

export const NOT_SURE: Choice = { id: "not_sure", label: "I am not sure" };

export const WHAT_FOR_OUT: AnswerChoice[] = [
  { id: "cement_steel", label: "Cement, steel or binding wire", effect: { forText: "Cement, steel or binding wire", category: code("5010") } },
  { id: "bricks_sand", label: "Bricks, blocks, sand or gravel", effect: { forText: "Bricks, blocks, sand or gravel", category: code("5020") } },
  { id: "labour_crew", label: "A labour contractor's crew", effect: { forText: "A labour contractor's crew", category: code("5030") } },
  {
    id: "specialist",
    label: "A specialist (electrician, plumber, tile fixer)",
    effect: { forText: "A specialist (electrician, plumber, tile fixer)", category: code("5040") },
  },
  { id: "equipment_hire", label: "Hiring equipment (mixer, scaffolding)", effect: { forText: "Hiring equipment (mixer, scaffolding)", category: code("5050") } },
  { id: "permit_fee", label: "A permit or official fee", effect: { forText: "A permit or official fee", category: code("5060") } },
  {
    id: "small_site_items",
    label: "Small site items (nails, screws, string)",
    effect: { forText: "Small site items (nails, screws, string)", category: code("6010") },
  },
  { id: "office_costs", label: "Office costs (rent, phone, stationery)", effect: { forText: "Office costs (rent, phone, stationery)", category: code("6020") } },
  {
    id: "advance_to_contractor",
    label: "Money paid to a contractor before the work",
    effect: { forText: "Money paid to a contractor before the work", category: code("1210") },
  },
  {
    id: "other_materials",
    label: "Other building materials (tiles, paint, wood, fittings)",
    effect: {
      forText: "Other building materials (tiles, paint, wood, fittings)",
      category: NONE,
      note: "Your list has no category for these building materials.",
    },
  },
  {
    id: "tool_to_keep",
    label: "A tool or equipment bought to keep",
    effect: { forText: "A tool or equipment bought to keep", category: NONE, note: "Your list has no category for a tool or equipment bought to keep." },
  },
  {
    id: "for_myself",
    label: "Something for me or my home",
    effect: { forText: "Something for the owner or the owner's home", site: NOT_A_SITE_COST, category: NONE, note: "You told us it was for yourself." },
  },
  {
    id: "something_else",
    label: "Something else",
    needsText: true,
    effect: { forText: "typed", toReviewer: { fields: ["category"], reason: "The builder described this payment in their own words. A person must choose the category." } },
  },
];

export const WHAT_FOR_IN: AnswerChoice[] = [
  { id: "client_before", label: "A client paid before the work", effect: { forText: "A client paid before the work", category: code("2010"), fromClient: true } },
  {
    id: "client_finished",
    label: "A client paid for finished work",
    effect: { forText: "A client paid for finished work", category: NONE, note: "Your list has no category for money earned. Ask your accountant.", fromClient: true },
  },
  { id: "supplier_refund", label: "Money back from a supplier", effect: { forText: "Money back from a supplier", becomesRefund: true } },
  { id: "loan", label: "A loan", effect: { forText: "A loan", site: NOT_A_SITE_COST, category: NONE, note: "Your list has no category for a loan." } },
  {
    id: "other_account",
    label: "From my other account",
    effect: { forText: "Money moved in from the owner's other account", site: NOT_A_SITE_COST, category: NONE, note: "A move between the owner's own accounts." },
  },
  {
    id: "own_money",
    label: "I put my own money in",
    effect: { forText: "Money the owner put in", site: NOT_A_SITE_COST, category: NONE, note: "Your list has no category for money the owner puts in." },
  },
  {
    id: "something_else",
    label: "Something else",
    needsText: true,
    effect: { forText: "typed", toReviewer: { fields: ["category"], reason: "The builder described this money in their own words. A person must choose the category." } },
  },
];

export const CASH_USE: AnswerChoice[] = [
  {
    id: "site_cash",
    label: "Cash for use at a site",
    effect: { forText: "Cash for use at a site", category: NONE, note: "Cash sent to a site. It becomes a cost when papers show what it bought." },
  },
  {
    id: "labour_cash",
    label: "Paid a labour crew in cash",
    effect: {
      forText: "Cash paid to a labour crew",
      category: NONE,
      note: "Cash paid to labour with no paper. A labour sheet or a signed slip is needed before it counts as a cost.",
    },
  },
  {
    id: "for_myself",
    label: "For myself",
    effect: { forText: "Cash the owner took", site: NOT_A_SITE_COST, category: NONE, note: "You told us it was for yourself." },
  },
  {
    id: "not_spent",
    label: "Not spent yet",
    effect: { forText: "Cash taken out and not spent yet", site: NOT_A_SITE_COST, category: NONE, note: "Cash taken out and not spent yet." },
  },
  {
    id: "several",
    label: "Several things",
    effect: {
      forText: "Cash used for several things",
      toReviewer: { fields: ["site", "category"], reason: "The cash paid for several things. A person must go through them with the builder." },
    },
  },
  {
    id: "something_else",
    label: "Something else",
    needsText: true,
    effect: { forText: "typed", toReviewer: { fields: ["category"], reason: "The builder described what the cash paid for. A person must choose the category." } },
  },
];

export const OWNER_TRANSFER: AnswerChoice[] = [
  {
    id: "for_myself",
    label: "Money for myself",
    effect: { forText: "Money the owner took out", site: NOT_A_SITE_COST, category: NONE, note: "Your list has no category for money the owner takes out." },
  },
  {
    id: "repaid_costs",
    label: "It paid me back for business costs I paid myself",
    effect: {
      forText: "Paying the owner back for business costs",
      toReviewer: { fields: ["site", "category"], reason: "Needs the receipts for the costs the owner paid." },
    },
  },
  {
    id: "repaid_loan",
    label: "It paid back money I lent the business",
    effect: {
      forText: "Paying back money the owner lent the business",
      site: NOT_A_SITE_COST,
      category: NONE,
      note: "Your list has no category for paying back the owner's loan.",
    },
  },
  {
    id: "something_else",
    label: "Something else",
    needsText: true,
    effect: { forText: "typed", toReviewer: { fields: ["site", "category"], reason: "The builder described this transfer in their own words. A person must decide." } },
  },
];

const SHARE_NOTE = "Used for work and for the owner. The share is your accountant's to set.";

/** Fuel and transport: a work answer gives 6010 and still leaves the site to ask. */
export const MIXED_USE_FUEL: AnswerChoice[] = [
  { id: "work", label: "A work vehicle or machine", effect: { category: code("6010") } },
  { id: "personal", label: "My own car", effect: { site: NOT_A_SITE_COST, category: NONE, note: "You told us it was for yourself." } },
  { id: "both", label: "Both", effect: { toReviewer: { fields: ["site", "category"], reason: SHARE_NOTE } } },
];

export const MIXED_USE_TRANSPORT: AnswerChoice[] = [
  { id: "work", label: "Moving things for work", effect: { category: code("6010") } },
  { id: "personal", label: "A trip of my own", effect: { site: NOT_A_SITE_COST, category: NONE, note: "You told us it was for yourself." } },
  { id: "both", label: "Both", effect: { toReviewer: { fields: ["site", "category"], reason: SHARE_NOTE } } },
];

export const MIXED_USE_PHONE: AnswerChoice[] = [
  { id: "work", label: "The office phone or a work phone", effect: { site: OFFICE, category: code("6020") } },
  { id: "personal", label: "My own phone", effect: { site: NOT_A_SITE_COST, category: NONE, note: "You told us it was for yourself." } },
  { id: "both", label: "One phone for both", effect: { toReviewer: { fields: ["site", "category"], reason: SHARE_NOTE } } },
];

export const CLIENT_MONEY: AnswerChoice[] = [
  { id: "finished", label: "Yes, the work was finished", effect: { category: NONE, note: "Your list has no category for money earned. Ask your accountant." } },
  { id: "before", label: "No, it was paid before the work", effect: { category: code("2010") } },
  {
    id: "partly",
    label: "Partly",
    effect: { toReviewer: { fields: ["category"], reason: "Part of the work was finished when the money came. Your accountant decides how to show it." } },
  },
];

/** The reasons a builder can give when a paper's amount differs from the payment. */
export const AMOUNT_DIFFERS: { id: string; label: string; reason: string }[] = [
  { id: "yes_part", label: "Yes. It is a part payment: more to pay", reason: "A part payment: more to pay" },
  { id: "yes_discount", label: "Yes. The price changed or there was a discount", reason: "The price changed or there was a discount" },
  { id: "yes_also_other", label: "Yes. This payment also paid for something else", reason: "This payment also paid for something else" },
  { id: "yes_held_back", label: "Yes. An amount was held back", reason: "An amount was held back" },
];

/** Every table above that sets a category from an answer is a draft too. */
export const ANSWER_TABLES: { title: string; choices: AnswerChoice[] }[] = [
  { title: "What did this payment buy", choices: WHAT_FOR_OUT },
  { title: "What was this money", choices: WHAT_FOR_IN },
  { title: "What was the cash for", choices: CASH_USE },
  { title: "What was the transfer to the owner for", choices: OWNER_TRANSFER },
  { title: "What was this fuel for", choices: MIXED_USE_FUEL },
  { title: "What was this transport for", choices: MIXED_USE_TRANSPORT },
  { title: "Whose phone is this", choices: MIXED_USE_PHONE },
  { title: "Was the client's work finished", choices: CLIENT_MONEY },
];
