// The right answers for the sample week, written from the papers BEFORE the
// matching code existed. The score page compares the desk with this file.
//
// Honest about who wrote it: see AUTHORSHIP. If the desk and this file disagree,
// the rule is to find out which one broke SPEC.md, never to edit this file so a
// score looks better. Every change made after the first run is listed in CHANGES.
import type { CategoryValue, ExpectedLine, SiteValue } from "../core/types.ts";

export const AUTHORSHIP = {
  draftedBy: "the founder's AI co-founder (Claude Code), from the sample papers",
  draftedOn: "2026-12-11",
  /** The day the founder confirmed each line herself, or null. */
  confirmedByFounderOn: null as string | null,
  /** The day a qualified accountant checked them, or null. Claude never fills this in. */
  checkedByAccountantOn: null as string | null,
};

/** Changes made to this file after the desk first ran, each with its reason. */
export const CHANGES: { on: string; what: string; why: string }[] = [];

const site = (siteId: string): SiteValue => ({ kind: "site", siteId });
const code = (c: string): CategoryValue => ({ kind: "code", code: c });
const OFFICE: SiteValue = { kind: "office" };
const NOT_A_SITE_COST: SiteValue = { kind: "not_a_site_cost" };
const NONE: CategoryValue = { kind: "none" };
const ASK = { expect: "ask" } as const;

/**
 * The first run, before any answer. A value says which kind of evidence it must
 * rest on: reaching the right value from anything else counts as a guess.
 */
export const EXPECTED_FIRST_RUN: ExpectedLine[] = [
  // 1. DEPOSIT FROM CLIENT HOUSE 3 BOOKING: the bank's words say all three.
  {
    lineId: "L01",
    for: { expect: "value", mustMention: ["deposit"], rests: ["bank"] },
    site: { expect: "value", value: site("house-3"), rests: ["bank"] },
    category: { expect: "value", value: code("2010"), rests: ["bank"] },
  },
  // 2. IRONLINE STEEL TRADERS INV 2231: invoice 2231 names the steel and "Deliver to: Plot 14".
  {
    lineId: "L02",
    for: { expect: "value", mustMention: ["steel bar"], rests: ["receipt"] },
    site: { expect: "value", value: site("house-3"), rests: ["receipt"] },
    category: { expect: "value", value: code("5010"), rests: ["receipt"] },
  },
  // 3. MUNICIPAL BUILDING APPROVAL FEE PLOT 14: the bank's words only.
  {
    lineId: "L03",
    for: { expect: "value", mustMention: ["fee"], rests: ["bank"] },
    site: { expect: "value", value: site("house-3"), rests: ["bank"] },
    category: { expect: "value", value: code("5060"), rests: ["bank"] },
  },
  // 4. CASH WITHDRAWAL ATM: nothing says what the cash was for. A bill only prompts a question.
  { lineId: "L04", for: ASK, site: ASK, category: ASK },
  // 5. SUNRISE CEMENT DEPOT: the invoice shows cement; the caption sent with it shows Plot 14.
  {
    lineId: "L05",
    for: { expect: "value", mustMention: ["cement"], rests: ["receipt"] },
    site: { expect: "value", value: site("house-3"), rests: ["message"] },
    category: { expect: "value", value: code("5010"), rests: ["receipt"] },
  },
  // 6. REDCLAY BRICK KILN: the slip shows bricks; its plot number is hidden by a dark mark.
  {
    lineId: "L06",
    for: { expect: "value", mustMention: ["bricks"], rests: ["receipt"] },
    site: ASK,
    category: { expect: "value", value: code("5020"), rests: ["receipt"] },
  },
  // 7. RIVERBED SAND AND GRAVEL: two slips fit one payment, so nothing is linked.
  { lineId: "L07", for: ASK, site: ASK, category: ASK },
  // 8. CITY HARDWARE MART: a shop's name is not a purchase. The cash memo is for another amount.
  { lineId: "L08", for: ASK, site: ASK, category: ASK },
  // 9. MIXMASTER EQUIPMENT HIRE: the slip says Plot 14, its caption says House 2.
  {
    lineId: "L09",
    for: { expect: "value", mustMention: ["mixer"], rests: ["receipt"] },
    site: ASK,
    category: { expect: "value", value: code("5050"), rests: ["receipt"] },
  },
  // 10. QUICKFUEL STATION: the slip shows diesel. Fuel can be personal, and no site is written.
  {
    lineId: "L10",
    for: { expect: "value", mustMention: ["diesel"], rests: ["receipt"] },
    site: ASK,
    category: ASK,
  },
  // 11. ADVANCE TO TILE FIXER HOUSE 2: the bank's words. The message about it is a request.
  {
    lineId: "L11",
    for: { expect: "value", mustMention: ["before the work"], rests: ["bank"] },
    site: { expect: "value", value: site("house-2"), rests: ["bank"] },
    category: { expect: "value", value: code("1210"), rests: ["bank"] },
  },
  // 12. MOBILE BILL NOVEMBER: a phone bill, but whose phone?
  {
    lineId: "L12",
    for: { expect: "value", mustMention: ["phone bill"], rests: ["bank"] },
    site: ASK,
    category: ASK,
  },
  // 13. CLIENT PAYMENT HOUSE 1 FINAL INSTALMENT: the category depends on whether the work was finished.
  {
    lineId: "L13",
    for: { expect: "value", mustMention: ["client"], rests: ["bank"] },
    site: { expect: "value", value: site("house-1"), rests: ["bank"] },
    category: ASK,
  },
  // 14. BRIGHTWIRE ELECTRICAL SERVICES: the payment equals the balance written on bill 114.
  {
    lineId: "L14",
    for: { expect: "value", mustMention: ["wiring"], rests: ["receipt"] },
    site: { expect: "value", value: site("house-2"), rests: ["receipt"] },
    category: { expect: "value", value: code("5040"), rests: ["receipt"] },
  },
  // 15. CLEARFLOW PLUMBING WORKS: bill 58, dated three days before.
  {
    lineId: "L15",
    for: { expect: "value", mustMention: ["plumbing"], rests: ["receipt"] },
    site: { expect: "value", value: site("house-1"), rests: ["receipt"] },
    category: { expect: "value", value: code("5040"), rests: ["receipt"] },
  },
  // 16. SKYFRAME SCAFFOLD RENTAL NOV: the only invoice is 25 days older than the payment.
  { lineId: "L16", for: ASK, site: ASK, category: ASK },
  // 17. SUNRISE CEMENT DEPOT REFUND: the credit note is against invoice 4417, so it follows line 5.
  {
    lineId: "L17",
    for: { expect: "value", mustMention: ["returned"], rests: ["receipt"] },
    site: { expect: "value", value: site("house-3"), rests: ["follows"] },
    category: { expect: "value", value: code("5010"), rests: ["follows"] },
  },
  // 18. TRANSFER CREW CONTRACTOR WEEK 48: the labour sheet names two sites. Shared, never split.
  {
    lineId: "L18",
    for: { expect: "value", mustMention: ["crew labour"], rests: ["receipt"] },
    site: { expect: "value", value: { kind: "shared", siteIds: ["house-2", "house-3"] }, rests: ["receipt"] },
    category: { expect: "value", value: code("5030"), rests: ["receipt"] },
  },
  // 19. TRANSFER TO OWNER PERSONAL ACCOUNT: only the owner knows.
  { lineId: "L19", for: ASK, site: ASK, category: ASK },
  // 20. OFFICE RENT DECEMBER: the bank's words.
  {
    lineId: "L20",
    for: { expect: "value", mustMention: ["office rent"], rests: ["bank"] },
    site: { expect: "value", value: OFFICE, rests: ["bank"] },
    category: { expect: "value", value: code("6020"), rests: ["bank"] },
  },
];

/** The papers the desk should link on the first run. Every other line should have none. */
export const EXPECTED_LINKS: Record<string, string[]> = {
  L02: ["R01"],
  L05: ["R03"],
  L06: ["R04"],
  L09: ["R08"],
  L10: ["R09"],
  L14: ["R10"],
  L15: ["R11"],
  L17: ["R13"],
  L18: ["R14"],
};

/** The builder's answers in the demo, in order. Each names a question and a choice. */
export const ANSWER_SCRIPT: { questionId: string; choiceId: string; note: string }[] = [
  { questionId: "Q-L16-confirm_paper-R12", choiceId: "yes", note: "The old scaffolding invoice is the one that was paid." },
  { questionId: "Q-L06-which_site", choiceId: "site:house-3", note: "The bricks went to Plot 14." },
  { questionId: "Q-L04-cash_for_bill-R10", choiceId: "yes", note: "The cash was the electrician's advance." },
  { questionId: "Q-L08-what_for", choiceId: "small_site_items", note: "Small site items from the hardware shop." },
  { questionId: "Q-L08-which_site", choiceId: "site:house-3", note: "Not the house on the look-alike cash memo." },
  { questionId: "Q-L07-which_paper", choiceId: "paper:R05", note: "The payment was for the older load." },
  { questionId: "Q-L09-conflict-site", choiceId: "site:house-2", note: "The mixer was not where its slip says." },
  { questionId: "Q-L10-mixed_use", choiceId: "work", note: "Fuel for the site pickup." },
  { questionId: "Q-L10-which_site", choiceId: "shared", note: "The pickup serves every site." },
  { questionId: "Q-L12-mixed_use", choiceId: "work", note: "The office phone." },
  { questionId: "Q-L19-owner_transfer", choiceId: "for_myself", note: "Money the owner took out." },
  { questionId: "Q-L13-client_money", choiceId: "finished", note: "House 1 was handed over before the money came." },
];

/** Where every line must end after the whole script: all twenty checked. */
export const EXPECTED_FINAL: { lineId: string; site: SiteValue; category: CategoryValue }[] = [
  { lineId: "L01", site: site("house-3"), category: code("2010") },
  { lineId: "L02", site: site("house-3"), category: code("5010") },
  { lineId: "L03", site: site("house-3"), category: code("5060") },
  { lineId: "L04", site: site("house-2"), category: code("5040") },
  { lineId: "L05", site: site("house-3"), category: code("5010") },
  { lineId: "L06", site: site("house-3"), category: code("5020") },
  { lineId: "L07", site: site("house-2"), category: code("5020") },
  { lineId: "L08", site: site("house-3"), category: code("6010") },
  { lineId: "L09", site: site("house-2"), category: code("5050") },
  { lineId: "L10", site: { kind: "shared", siteIds: [] }, category: code("6010") },
  { lineId: "L11", site: site("house-2"), category: code("1210") },
  { lineId: "L12", site: OFFICE, category: code("6020") },
  { lineId: "L13", site: site("house-1"), category: NONE },
  { lineId: "L14", site: site("house-2"), category: code("5040") },
  { lineId: "L15", site: site("house-1"), category: code("5040") },
  { lineId: "L16", site: site("house-2"), category: code("5050") },
  { lineId: "L17", site: site("house-3"), category: code("5010") },
  { lineId: "L18", site: { kind: "shared", siteIds: ["house-2", "house-3"] }, category: code("5030") },
  { lineId: "L19", site: NOT_A_SITE_COST, category: NONE },
  { lineId: "L20", site: OFFICE, category: code("6020") },
];

/**
 * Each sample line and the golden case of step 6 it was made from
 * (venture/toolkit/tiny-worker/golden/cases.jsonl). A test checks the bank's
 * words and amounts are the same in both.
 */
export const GOLDEN_IDS: Record<string, string> = {
  L01: "c14", L02: "c02", L03: "c10", L04: "a03", L05: "c01", L06: "c03", L07: "c04", L08: "a01", L09: "c08", L10: "c11",
  L11: "c15", L12: "c13", L13: "x02", L14: "c06", L15: "c07", L16: "c09", L17: "a02", L18: "c05", L19: "x01", L20: "c12",
};

/** Hand counts of the first run, kept only so a test can catch a drift. Screens never read these. */
export const HAND_COUNT_FIRST_RUN = {
  checked: 10,
  waiting: 10,
  fieldsSupported: 38,
  questionsOpen: 12,
  paymentsWithQuestions: 10,
  // Money out by site, in the smallest unit.
  outBySite: {
    "house-1": 1_980_000,
    "house-2": 4_230_000,
    "house-3": 23_690_000,
    shared: 3_800_000,
    office: 3_000_000,
    not_a_site_cost: 0,
    unknown: 20_365_000,
  },
  // Money out by what it rests on.
  outByBasis: { paper: 38_495_000, message: 0, bank: 5_650_000, answer: 0, nothing: 12_920_000 },
};

/** Hand counts after the whole answer script. */
export const HAND_COUNT_FINAL = {
  checked: 20,
  outBySite: {
    "house-1": 1_980_000,
    "house-2": 9_955_000,
    "house-3": 30_435_000,
    shared: 3_985_000,
    office: 3_210_000,
    not_a_site_cost: 7_500_000,
    unknown: 0,
  },
  outByCategory: {
    "5010": 22_750_000,
    "5020": 8_275_000,
    "5030": 3_800_000,
    "5040": 6_710_000,
    "5050": 1_850_000,
    "5060": 940_000,
    "6010": 530_000,
    "6020": 3_210_000,
    "1210": 1_500_000,
    none: 7_500_000,
    unknown: 0,
  },
};
