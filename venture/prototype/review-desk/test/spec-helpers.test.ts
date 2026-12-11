// SPEC.md section 6 (the small helpers), section 8.1 (the bank-words rows) and
// section 8.2 (the item table).
//
// An independent tester wrote this file from SPEC.md and API.md alone, without
// seeing any code in src/core/. Each expected answer was worked out by hand
// from the rule named in the comment above the test. The names are the made-up
// names of the sample week in src/sample/. Nothing here is real.
//
// This file was written without being run, so its first run is also its first
// check. When a test fails, read the rule it names in SPEC.md before changing
// the code or the test.
import { describe, expect, it } from "vitest";
import { categoryOfItem, matchBankWords } from "../src/core/rules.ts";
import {
  findReference,
  nameTokens,
  namesAgree,
  referenceKey,
  referencesAgree,
  sitesNamed,
  tokens,
} from "../src/core/text.ts";
import type { BankLine, Direction, PaperKind } from "../src/core/types.ts";
import { SAMPLE_PROFILE } from "../src/sample/profile.ts";

// ---------------------------------------------------------------- what the tests start from

/** The three made-up sites of the sample builder. */
const SITES = SAMPLE_PROFILE.sites;

/** The stop words of SPEC.md section 6. */
const STOP_WORDS = ["THE", "AND", "OF", "CO", "INV", "INVOICE", "BILL", "REF", "NO", "DR", "CR"];

/** The label words of SPEC.md section 5. */
const LABEL_WORDS = ["INV", "INVOICE", "BILL", "REF", "NO"];

/**
 * The twenty bank lines of the sample week (src/sample/bank.csv), each with
 * what SPEC.md says about its words.
 */
const SAMPLE_BANK_LINES: {
  id: string;
  words: string;
  direction: Direction;
  /** The bank-words row of section 8.1 that fits, or undefined when none does. */
  bankWordsRow: string | undefined;
  /** The sites the bank's words name, by section 6. */
  siteIds: string[];
}[] = [
  { id: "L01", words: "DEPOSIT FROM CLIENT HOUSE 3 BOOKING", direction: "in", bankWordsRow: "BW4", siteIds: ["house-3"] },
  { id: "L02", words: "IRONLINE STEEL TRADERS INV 2231", direction: "out", bankWordsRow: undefined, siteIds: [] },
  { id: "L03", words: "MUNICIPAL BUILDING APPROVAL FEE PLOT 14", direction: "out", bankWordsRow: "BW3", siteIds: ["house-3"] },
  { id: "L04", words: "CASH WITHDRAWAL ATM", direction: "out", bankWordsRow: "BW9", siteIds: [] },
  { id: "L05", words: "SUNRISE CEMENT DEPOT", direction: "out", bankWordsRow: undefined, siteIds: [] },
  { id: "L06", words: "REDCLAY BRICK KILN", direction: "out", bankWordsRow: undefined, siteIds: [] },
  { id: "L07", words: "RIVERBED SAND AND GRAVEL", direction: "out", bankWordsRow: undefined, siteIds: [] },
  { id: "L08", words: "CITY HARDWARE MART", direction: "out", bankWordsRow: undefined, siteIds: [] },
  { id: "L09", words: "MIXMASTER EQUIPMENT HIRE", direction: "out", bankWordsRow: undefined, siteIds: [] },
  { id: "L10", words: "QUICKFUEL STATION", direction: "out", bankWordsRow: undefined, siteIds: [] },
  { id: "L11", words: "ADVANCE TO TILE FIXER HOUSE 2", direction: "out", bankWordsRow: "BW6", siteIds: ["house-2"] },
  { id: "L12", words: "MOBILE BILL NOVEMBER", direction: "out", bankWordsRow: "BW2", siteIds: [] },
  { id: "L13", words: "CLIENT PAYMENT HOUSE 1 FINAL INSTALMENT", direction: "in", bankWordsRow: "BW5", siteIds: ["house-1"] },
  { id: "L14", words: "BRIGHTWIRE ELECTRICAL SERVICES", direction: "out", bankWordsRow: undefined, siteIds: [] },
  { id: "L15", words: "CLEARFLOW PLUMBING WORKS", direction: "out", bankWordsRow: undefined, siteIds: [] },
  { id: "L16", words: "SKYFRAME SCAFFOLD RENTAL NOV", direction: "out", bankWordsRow: undefined, siteIds: [] },
  { id: "L17", words: "SUNRISE CEMENT DEPOT REFUND", direction: "in", bankWordsRow: "BW10", siteIds: [] },
  { id: "L18", words: "TRANSFER CREW CONTRACTOR WEEK 48", direction: "out", bankWordsRow: "BW7", siteIds: [] },
  { id: "L19", words: "TRANSFER TO OWNER PERSONAL ACCOUNT", direction: "out", bankWordsRow: "BW8", siteIds: [] },
  { id: "L20", words: "OFFICE RENT DECEMBER", direction: "out", bankWordsRow: "BW1", siteIds: [] },
];

// ---------------------------------------------------------------- helpers for these tests only

/** Upper case, so a test does not depend on how an unknown site word is written back. */
function upper(words: string[]): string[] {
  return words.map((word) => word.toUpperCase());
}

/** What a text says about the three sample sites. */
function named(text: string): { siteIds: string[]; unknownWords: string[] } {
  const found = sitesNamed(text, SITES);
  return { siteIds: found.siteIds, unknownWords: upper(found.unknownWords) };
}

/** A bank line with only the parts a bank-words row looks at: the words and the direction. */
function bankLine(words: string, direction: Direction): BankLine {
  return { id: "L01", row: 1, date: "2026-11-23", words, amountMinor: 100_000, direction, notices: [] };
}

/**
 * The label of the bank-words row that matched ("BW1" to "BW10"), or undefined
 * when no row matched. API.md does not say which field of a row holds its
 * label, so this looks for the one text field that reads like a label.
 */
function matchedRow(words: string, direction: Direction): string | undefined {
  const row: unknown = matchBankWords(bankLine(words, direction));
  if (row === undefined) return undefined;
  if (typeof row !== "object" || row === null) {
    throw new Error("matchBankWords gave something that is neither a row nor undefined.");
  }
  for (const value of Object.values(row)) {
    if (typeof value === "string" && /^BW\d+$/.test(value)) return value;
  }
  throw new Error("matchBankWords gave a row, and this test could not find its label: a text field that reads BW1 to BW10.");
}

// ---------------------------------------------------------------- section 6: tokens

describe("SPEC 6: tokens", () => {
  // Section 6, "Tokens": upper case, and split on anything that is not a letter or a digit.
  it("gives the words of a bank line as tokens, in order", () => {
    expect(tokens("IRONLINE STEEL TRADERS INV 2231")).toEqual(["IRONLINE", "STEEL", "TRADERS", "INV", "2231"]);
  });

  // Section 6, "Tokens": upper case. A supplier's name on a paper is written in mixed case.
  it("makes every letter upper case", () => {
    expect(tokens("Riverbed Sand and Gravel")).toEqual(["RIVERBED", "SAND", "AND", "GRAVEL"]);
  });

  // Section 6, "Tokens": a colon, a hyphen, a full stop, a slash and a comma are
  // not letters or digits, so each one splits the text.
  it("splits on punctuation as well as on spaces", () => {
    expect(tokens("Deliver to: Plot 14")).toEqual(["DELIVER", "TO", "PLOT", "14"]);
    expect(tokens("SR-271")).toEqual(["SR", "271"]);
    expect(tokens("Invoice no. 2231")).toEqual(["INVOICE", "NO", "2231"]);
    expect(tokens("Steel bar 1/2 inch, 380 kg")).toEqual(["STEEL", "BAR", "1", "2", "INCH", "380", "KG"]);
  });

  // Section 6, "Tokens": only something that is not a letter or a digit splits,
  // so a letter next to a digit stays in the same token.
  it("keeps letters and digits that touch in one token", () => {
    expect(tokens("R04.png")).toEqual(["R04", "PNG"]);
  });

  // Section 6, "Tokens": a token is made of letters and digits. Punctuation at
  // the start or the end of a text must not leave an empty token behind, because
  // an empty token would later count as a name.
  it("never gives an empty token", () => {
    expect(tokens("")).toEqual([]);
    expect(tokens(" ,.; ")).toEqual([]);
    expect(tokens(", Plot 14.")).toEqual(["PLOT", "14"]);
  });
});

// ---------------------------------------------------------------- section 6: name tokens

describe("SPEC 6: name tokens", () => {
  // Section 6, "Name tokens": INV is a stop word and 2231 is made only of digits, so both go.
  it("drops the label word and the number from the steel supplier's bank line", () => {
    expect(nameTokens("IRONLINE STEEL TRADERS INV 2231")).toEqual(["IRONLINE", "STEEL", "TRADERS"]);
  });

  // Section 6, "Name tokens": AND is a stop word.
  it("drops AND from the sand supplier's name", () => {
    expect(nameTokens("Riverbed Sand and Gravel")).toEqual(["RIVERBED", "SAND", "GRAVEL"]);
  });

  // Section 6, "Name tokens": 48 is made only of digits, so it goes. CREW and
  // CONTRACTOR stay, although CR and CO are stop words, because a stop word is a whole token.
  it("drops a token made only of digits and keeps words that only begin like a stop word", () => {
    expect(nameTokens("TRANSFER CREW CONTRACTOR WEEK 48")).toEqual(["TRANSFER", "CREW", "CONTRACTOR", "WEEK"]);
  });

  // Section 6, "Name tokens": BILL is a stop word. NOVEMBER and NOV are not the
  // stop word NO, and REFUND is not the stop word REF.
  it("treats a stop word as a whole token only", () => {
    expect(nameTokens("MOBILE BILL NOVEMBER")).toEqual(["MOBILE", "NOVEMBER"]);
    expect(nameTokens("SKYFRAME SCAFFOLD RENTAL NOV")).toEqual(["SKYFRAME", "SCAFFOLD", "RENTAL", "NOV"]);
    expect(nameTokens("SUNRISE CEMENT DEPOT REFUND")).toEqual(["SUNRISE", "CEMENT", "DEPOT", "REFUND"]);
  });

  // Section 6, "Name tokens": the full list of stop words. Tokens are upper case,
  // so a stop word written in lower case is dropped too.
  for (const stopWord of STOP_WORDS) {
    it(`drops the stop word ${stopWord}, in upper or lower case`, () => {
      expect(nameTokens(`${stopWord} SUNRISE`)).toEqual(["SUNRISE"]);
      expect(nameTokens(`Sunrise ${stopWord.toLowerCase()}`)).toEqual(["SUNRISE"]);
    });
  }

  // Section 6, "Name tokens": only a token made of digits alone is dropped. R04 holds a letter.
  it("keeps a token that mixes letters and digits", () => {
    expect(nameTokens("R04")).toEqual(["R04"]);
  });

  // Section 6, "Name tokens": nothing is left when every token is a number or a stop word.
  it("gives nothing for digits and stop words alone", () => {
    expect(nameTokens("2231")).toEqual([]);
    expect(nameTokens("INV 2231")).toEqual([]);
    expect(nameTokens("The Co")).toEqual([]);
    expect(nameTokens("")).toEqual([]);
  });
});

// ---------------------------------------------------------------- section 6: names

describe("SPEC 6: names agree, differ or are unknown", () => {
  // Section 6, "Names agree": both sides have name tokens, every token of the
  // smaller set is in the larger, and a shared token has four or more letters.
  // Each pair is a bank line of the sample and the supplier written on its paper.
  // For example SKYFRAME, SCAFFOLD, RENTAL are all among SKYFRAME, SCAFFOLD, RENTAL, NOV.
  const SAME_NAME: { bankWords: string; supplier: string }[] = [
    { bankWords: "IRONLINE STEEL TRADERS INV 2231", supplier: "Ironline Steel Traders" },
    { bankWords: "SUNRISE CEMENT DEPOT", supplier: "Sunrise Cement Depot" },
    { bankWords: "REDCLAY BRICK KILN", supplier: "Redclay Brick Kiln" },
    { bankWords: "RIVERBED SAND AND GRAVEL", supplier: "Riverbed Sand and Gravel" },
    { bankWords: "CITY HARDWARE MART", supplier: "City Hardware Mart" },
    { bankWords: "MIXMASTER EQUIPMENT HIRE", supplier: "Mixmaster Equipment Hire" },
    { bankWords: "QUICKFUEL STATION", supplier: "Quickfuel Station" },
    { bankWords: "BRIGHTWIRE ELECTRICAL SERVICES", supplier: "Brightwire Electrical Services" },
    { bankWords: "CLEARFLOW PLUMBING WORKS", supplier: "Clearflow Plumbing Works" },
    { bankWords: "SKYFRAME SCAFFOLD RENTAL NOV", supplier: "Skyframe Scaffold Rental" },
    { bankWords: "SUNRISE CEMENT DEPOT REFUND", supplier: "Sunrise Cement Depot" },
    { bankWords: "TRANSFER CREW CONTRACTOR WEEK 48", supplier: "Crew contractor" },
  ];
  for (const pair of SAME_NAME) {
    it(`finds that "${pair.bankWords}" and "${pair.supplier}" agree, whichever comes first`, () => {
      expect(namesAgree(pair.bankWords, pair.supplier)).toBe("agree");
      expect(namesAgree(pair.supplier, pair.bankWords)).toBe("agree");
    });
  }

  // Section 6, "Names agree": a short name agrees with a longer one that holds
  // all of its tokens. These are the payees two sample messages quote.
  it("finds that a payee quoted in a message agrees with the longer name in the bank's words", () => {
    expect(namesAgree("Sunrise", "SUNRISE CEMENT DEPOT")).toBe("agree");
    expect(namesAgree("City Hardware", "CITY HARDWARE MART")).toBe("agree");
  });

  // Section 6: "Otherwise they differ". Both sides have name tokens and no token is shared.
  const OTHER_NAME: { a: string; b: string }[] = [
    { a: "SUNRISE CEMENT DEPOT", b: "Redclay Brick Kiln" },
    { a: "RIVERBED SAND AND GRAVEL", b: "Redclay Brick Kiln" },
    { a: "CITY HARDWARE MART", b: "Mixmaster Equipment Hire" },
    { a: "CASH WITHDRAWAL ATM", b: "Brightwire Electrical Services" },
  ];
  for (const pair of OTHER_NAME) {
    it(`finds that "${pair.a}" and "${pair.b}" differ, whichever comes first`, () => {
      expect(namesAgree(pair.a, pair.b)).toBe("differ");
      expect(namesAgree(pair.b, pair.a)).toBe("differ");
    });
  }

  // Section 6, "Names agree": every token of the smaller set must be in the
  // larger. Here both sets have three tokens and STEEL is not in the other set,
  // so two shared words are not enough.
  it("finds that two names differ when one word is not shared, even if two others are", () => {
    expect(namesAgree("SUNRISE CEMENT DEPOT", "Sunrise Steel Depot")).toBe("differ");
  });

  // Section 6, "Names agree": a shared token must have four or more letters.
  // NOV has three. Both sides have name tokens, so the answer is not "unknown",
  // and SPEC.md says "Otherwise they differ".
  it("does not let a three-letter word alone make two names agree", () => {
    expect(namesAgree("SKYFRAME SCAFFOLD RENTAL NOV", "Nov")).toBe("differ");
  });

  // Section 6, "Names agree": CREW has exactly four letters, which is enough.
  it("lets one shared word of four letters make two names agree", () => {
    expect(namesAgree("TRANSFER CREW CONTRACTOR WEEK 48", "Crew")).toBe("agree");
  });

  // Section 6: "Unknown when one side has none". A name made only of digits or
  // stop words has no name tokens.
  const NO_NAME: { empty: string; other: string }[] = [
    { empty: "2231", other: "Ironline Steel Traders" },
    { empty: "INV 2231", other: "Ironline Steel Traders" },
    { empty: "The Co", other: "Sunrise Cement Depot" },
    { empty: "", other: "Sunrise Cement Depot" },
  ];
  for (const pair of NO_NAME) {
    it(`cannot tell whether "${pair.empty}" is "${pair.other}", because one side holds no name`, () => {
      expect(namesAgree(pair.empty, pair.other)).toBe("unknown");
      expect(namesAgree(pair.other, pair.empty)).toBe("unknown");
    });
  }
});

// ---------------------------------------------------------------- section 6: references

describe("SPEC 6: reference keys", () => {
  // Section 6, "Reference key": the runs of letters and the runs of digits,
  // upper case, with leading label words dropped. Both examples are in SPEC.md.
  it(`reads "Invoice no. 2231" as the key 2231, and "SR-271" as the key SR, 271`, () => {
    expect(referenceKey("Invoice no. 2231")).toEqual(["2231"]);
    expect(referenceKey("SR-271")).toEqual(["SR", "271"]);
  });

  // Section 6 with section 5: the label words are INV, INVOICE, BILL, REF and NO.
  // A label word at the start is dropped.
  it("drops each label word at the start", () => {
    expect(referenceKey("INV 2231")).toEqual(["2231"]);
    expect(referenceKey("invoice 4417")).toEqual(["4417"]);
    expect(referenceKey("Bill no 114")).toEqual(["114"]);
    expect(referenceKey("Ref 58")).toEqual(["58"]);
    expect(referenceKey("No. 3312")).toEqual(["3312"]);
  });

  // Section 6, "Reference key": upper case.
  it("makes the letters of a key upper case", () => {
    expect(referenceKey("sr 271")).toEqual(["SR", "271"]);
  });

  // Section 6, "Reference key": a run of letters and a run of digits are two
  // parts of the key, even when nothing sits between them.
  it("keeps a run of letters apart from a run of digits", () => {
    expect(referenceKey("SR271")).toEqual(["SR", "271"]);
    expect(referenceKey("CN-118")).toEqual(["CN", "118"]);
  });

  // Section 6, "Reference key": the runs are kept as written, so where a number
  // is split matters. 12 then 3 is not 1 then 23.
  it("keeps each run of digits as it is written", () => {
    expect(referenceKey("2231")).toEqual(["2231"]);
    expect(referenceKey("12-3")).toEqual(["12", "3"]);
    expect(referenceKey("1-23")).toEqual(["1", "23"]);
  });
});

describe("SPEC 6: references agree, differ or are missing", () => {
  // Section 6: two references agree when both exist and the keys are equal.
  // INV and "Invoice no." are label words, so both keys are 2231.
  it(`finds that "INV 2231" and "Invoice no. 2231" agree`, () => {
    expect(referencesAgree("INV 2231", "Invoice no. 2231")).toBe("agree");
    expect(referencesAgree("Invoice no. 2231", "INV 2231")).toBe("agree");
  });

  // Section 6: the keys are upper case, and a hyphen or a space only splits. Both keys are SR, 271.
  it(`finds that "SR-271" and "sr 271" agree`, () => {
    expect(referencesAgree("SR-271", "sr 271")).toBe("agree");
    expect(referencesAgree("SR271", "SR-271")).toBe("agree");
  });

  // Section 6: the reference the bank's words give for line 2, the number on the
  // steel invoice, and the invoice number a sample message quotes.
  it("finds that a bank reference agrees with the same number on a paper or in a message", () => {
    expect(referencesAgree("2231", "2231")).toBe("agree");
    expect(referencesAgree("4417", "invoice 4417")).toBe("agree");
  });

  // Section 6: two references differ when both exist and the keys differ. The
  // same digits in another order are another number.
  it(`finds that "2231" and "2213" differ`, () => {
    expect(referencesAgree("2231", "2213")).toBe("differ");
    expect(referencesAgree("2213", "2231")).toBe("differ");
  });

  // Section 6: the key of 12-3 is 12, 3 and the key of 1-23 is 1, 23. The keys
  // differ, although the digits read 123 on both sides.
  it(`finds that "12-3" and "1-23" differ`, () => {
    expect(referencesAgree("12-3", "1-23")).toBe("differ");
  });

  // Section 6: the key SR, 271 is not the key 271, and the credit note's own
  // number is not the invoice it refunds.
  it("finds that references with different keys differ", () => {
    expect(referencesAgree("SR-271", "271")).toBe("differ");
    expect(referencesAgree("CN-118", "4417")).toBe("differ");
  });

  // Section 6: "none" when either reference is missing. A missing reference
  // never agrees and never differs.
  it(`answers "none" when either reference is missing`, () => {
    expect(referencesAgree(undefined, "2231")).toBe("none");
    expect(referencesAgree("2231", undefined)).toBe("none");
    expect(referencesAgree(null, "INV 2231")).toBe("none");
    expect(referencesAgree("SR-271", null)).toBe("none");
    expect(referencesAgree(undefined, undefined)).toBe("none");
    expect(referencesAgree(null, null)).toBe("none");
  });
});

describe("SPEC 5 and 6: finding a reference in the bank's words", () => {
  // Section 5, "Reference": a label word followed by a token that holds a digit.
  // This example is in SPEC.md and in API.md.
  it(`finds 2231 in "IRONLINE STEEL TRADERS INV 2231"`, () => {
    expect(findReference("IRONLINE STEEL TRADERS INV 2231")).toBe("2231");
  });

  // Section 5, "Reference": none of the other nineteen sample lines has a label
  // word followed by a token that holds a digit. "MOBILE BILL NOVEMBER" has the
  // label word BILL, but NOVEMBER holds no digit. In "SKYFRAME SCAFFOLD RENTAL
  // NOV" the token NOV is not the label word NO. In "TRANSFER CREW CONTRACTOR
  // WEEK 48" the number follows WEEK, which is not a label word.
  for (const line of SAMPLE_BANK_LINES) {
    if (line.id === "L02") continue;
    it(`${line.id}: finds no reference in "${line.words}"`, () => {
      expect(findReference(line.words)).toBeUndefined();
    });
  }

  // Section 5, "Reference": each of the five label words, in upper or lower case,
  // because tokens are upper case.
  for (const label of LABEL_WORDS) {
    it(`finds the number that follows the label word ${label}`, () => {
      expect(findReference(`SUNRISE CEMENT DEPOT ${label} 4417`)).toBe("4417");
      expect(findReference(`Sunrise Cement Depot ${label.toLowerCase()} 4417`)).toBe("4417");
    });
  }

  // Section 5, "Reference": INVOICE is followed by NO, which holds no digit, but
  // NO is itself a label word and is followed by 4417.
  it(`finds 4417 in "SUNRISE CEMENT DEPOT INVOICE NO 4417"`, () => {
    expect(findReference("SUNRISE CEMENT DEPOT INVOICE NO 4417")).toBe("4417");
  });

  // Section 5, "Reference": the token must hold a digit. It does not have to be
  // made of digits alone.
  it("finds a reference that mixes a letter with digits", () => {
    expect(findReference("PAYMENT REF A77 SKYFRAME")).toBe("A77");
  });

  // Section 5, "Reference": a label word is a whole token. NOV is not NO, and
  // INVENTORY is not INV.
  it("does not take a longer word for a label word", () => {
    expect(findReference("SKYFRAME SCAFFOLD RENTAL NOV 2026")).toBeUndefined();
    expect(findReference("INVENTORY 2231")).toBeUndefined();
  });

  // Section 5, "Reference": a number with no label word before it is not a reference.
  it("does not take a number alone for a reference", () => {
    expect(findReference("MUNICIPAL BUILDING APPROVAL FEE PLOT 14")).toBeUndefined();
    expect(findReference("2231")).toBeUndefined();
  });
});

// ---------------------------------------------------------------- section 6: sites

describe("SPEC 6: site names", () => {
  // Every test below rests on these three sites. If the sample profile changes,
  // this test says so before the others mislead anyone.
  it("starts from the three sample sites and the names people use for them", () => {
    expect(SITES.map((site) => ({ id: site.id, names: site.names }))).toEqual([
      { id: "house-1", names: ["House 1", "Plot 7"] },
      { id: "house-2", names: ["House 2", "Plot 19"] },
      { id: "house-3", names: ["House 3", "Plot 14"] },
    ]);
  });

  // Section 6, "Site names": each site has names people use. Tokens are upper
  // case, so the way a name is typed does not matter.
  for (const site of SITES) {
    for (const name of site.names) {
      it(`finds ${site.id} from the name "${name}", in upper, lower or mixed case`, () => {
        expect(named(name)).toEqual({ siteIds: [site.id], unknownWords: [] });
        expect(named(name.toUpperCase())).toEqual({ siteIds: [site.id], unknownWords: [] });
        expect(named(name.toLowerCase())).toEqual({ siteIds: [site.id], unknownWords: [] });
      });
    }
  }

  // Section 6, "Site names": "Plot 14" is a name of House 3.
  it(`finds house-3 in "PLOT 14"`, () => {
    expect(named("PLOT 14")).toEqual({ siteIds: ["house-3"], unknownWords: [] });
  });

  // Section 6, "Site names": a name matches on whole tokens, so PLOT 14 is not
  // found in PLOT 140. PLOT followed by a number that matches no site is an
  // unknown site word.
  it(`finds no site in "PLOT 140", and reports it as an unknown site word`, () => {
    expect(named("PLOT 140")).toEqual({ siteIds: [], unknownWords: ["PLOT 140"] });
  });

  // Section 6, "Site names": PLOT 14 is not found in PLOT 1 either. This is the
  // kiln slip of the sample, where a dark mark hides the digit after "Plot 1".
  it(`finds no site in "PLOT 1", and reports it as an unknown site word`, () => {
    expect(named("PLOT 1")).toEqual({ siteIds: [], unknownWords: ["PLOT 1"] });
    expect(named("Plot 1")).toEqual({ siteIds: [], unknownWords: ["PLOT 1"] });
  });

  // Section 6, "Site names": the word SITE is followed here by HOUSE, not by a
  // number, so it is not an unknown site word. HOUSE 2 is a name of House 2.
  it(`finds house-2 in "Site: House 2", with no unknown site word`, () => {
    expect(named("Site: House 2")).toEqual({ siteIds: ["house-2"], unknownWords: [] });
  });

  // Section 6, "Site names": one text can name two sites. API.md: the ids come
  // back in the order of the builder's sites.
  it(`finds two sites in "3 days at House 2, 3 days at Plot 14"`, () => {
    expect(named("3 days at House 2, 3 days at Plot 14")).toEqual({ siteIds: ["house-2", "house-3"], unknownWords: [] });
  });

  // Section 6 and the trap list of section 14: House 3 and Plot 14 are two names
  // of one site. API.md: each site comes back once.
  it(`treats "HOUSE 3" and "Plot 14" as one site`, () => {
    expect(named("HOUSE 3").siteIds).toEqual(["house-3"]);
    expect(named("Plot 14").siteIds).toEqual(["house-3"]);
    expect(named("HOUSE 3, also written Plot 14")).toEqual({ siteIds: ["house-3"], unknownWords: [] });
  });

  // API.md: sitesNamed returns each site once, in the order of the sites it was
  // given, not in the order of the text.
  it("lists the sites in the builder's order, not in the order of the text", () => {
    expect(named("PLOT 14 AND HOUSE 1").siteIds).toEqual(["house-1", "house-3"]);
  });

  // Section 6, "Site names", applied to each of the twenty sample bank lines.
  // Only four of them name a site, and none holds an unknown site word. In
  // "TRANSFER CREW CONTRACTOR WEEK 48" the number follows WEEK, which is not
  // PLOT, HOUSE or SITE.
  for (const line of SAMPLE_BANK_LINES) {
    const found = line.siteIds.length === 0 ? "no site" : line.siteIds.join(" and ");
    it(`${line.id}: finds ${found} in "${line.words}"`, () => {
      expect(named(line.words)).toEqual({ siteIds: line.siteIds, unknownWords: [] });
    });
  }

  // Section 6, "Site names", applied to the site phrases written on the sample papers.
  const PAPER_PHRASES: { phrase: string; siteId: string }[] = [
    { phrase: "Deliver to: Plot 14", siteId: "house-3" },
    { phrase: "Plot 19", siteId: "house-2" },
    { phrase: "Site: Plot 14", siteId: "house-3" },
    { phrase: "Site: House 1", siteId: "house-1" },
    { phrase: "Site: Plot 19", siteId: "house-2" },
  ];
  for (const paper of PAPER_PHRASES) {
    it(`finds ${paper.siteId} in the paper's phrase "${paper.phrase}", with no unknown site word`, () => {
      expect(named(paper.phrase)).toEqual({ siteIds: [paper.siteId], unknownWords: [] });
    });
  }

  // Section 6, "Site names", applied to whole sample messages. A site name is
  // found among other words, and a number after it ("House 2, 3 days") is
  // another token and does not change the name.
  it("finds the sites named inside whole messages of the sample chat", () => {
    expect(named("Cement from Sunrise has come. All 65 bags unloaded at Plot 14.")).toEqual({
      siteIds: ["house-3"],
      unknownWords: [],
    });
    expect(
      named("Mixer returned today. The slip says Plot 14, but the mixer was at House 2 all week, for the floor."),
    ).toEqual({ siteIds: ["house-2", "house-3"], unknownWords: [] });
    expect(named("This week's crew sheet. 3 days at House 2, 3 days at Plot 14. Total 38,000.")).toEqual({
      siteIds: ["house-2", "house-3"],
      unknownWords: [],
    });
    expect(
      named("The 400,000 from the House 1 client has come, the final payment. The handover was last Friday."),
    ).toEqual({ siteIds: ["house-1"], unknownWords: [] });
  });

  // Section 6, "Site names": a hyphen only splits tokens, so "Plot-14" holds the tokens PLOT and 14.
  it(`finds house-3 in "Plot-14"`, () => {
    expect(named("Plot-14")).toEqual({ siteIds: ["house-3"], unknownWords: [] });
  });

  // Section 6, "Site names": HOUSE, PLOT or SITE followed by a number that
  // matches no site is an unknown site word. No sample site is called House 30,
  // Plot 70, Plot 190 or Site 4.
  const UNKNOWN_WORDS: { text: string; word: string }[] = [
    { text: "HOUSE 30 BOOKING", word: "HOUSE 30" },
    { text: "DELIVERY PLOT 70", word: "PLOT 70" },
    { text: "DELIVERY PLOT 190", word: "PLOT 190" },
    { text: "MATERIAL FOR SITE 4", word: "SITE 4" },
  ];
  for (const unknown of UNKNOWN_WORDS) {
    it(`finds no site in "${unknown.text}", and reports "${unknown.word}" as an unknown site word`, () => {
      expect(named(unknown.text)).toEqual({ siteIds: [], unknownWords: [unknown.word] });
    });
  }

  // Section 6, "Site names": one text can hold a known site and an unknown site
  // word. Section 8.5 then makes the Site a question, so both must be reported.
  it("reports a known site and an unknown site word from the same text", () => {
    expect(named("PLOT 14 AND PLOT 22")).toEqual({ siteIds: ["house-3"], unknownWords: ["PLOT 22"] });
  });

  // Section 6, "Site names": a name matches on whole tokens. WAREHOUSE is not
  // the token HOUSE, so this text names no site and holds no unknown site word.
  it(`finds nothing in "WAREHOUSE 2 STORAGE"`, () => {
    expect(named("WAREHOUSE 2 STORAGE")).toEqual({ siteIds: [], unknownWords: [] });
  });

  // Section 6, "Site names": a text with no site name and no site word gives two empty lists.
  it("finds nothing in a text that names no site", () => {
    expect(named("SUNRISE CEMENT DEPOT")).toEqual({ siteIds: [], unknownWords: [] });
    expect(named("")).toEqual({ siteIds: [], unknownWords: [] });
  });
});

// ---------------------------------------------------------------- section 8.2: the item table

describe("SPEC 8.2: the item table", () => {
  // Section 8.2: an item's name part is its text before the first comma, colon
  // or digit. It maps to a category when the name part ends with a phrase of the
  // table (a final S is ignored) and the paper is of the kind the table shows.
  // The first rows are the items on the sample papers. The rest cover the other
  // phrases of the table.
  const MAPPED: { text: string; kind: PaperKind; code: string }[] = [
    { text: "Steel bar 1/2 inch, 380 kg", kind: "goods", code: "5010" },
    { text: "Steel bar 3/8 inch, 190 kg", kind: "goods", code: "5010" },
    { text: "OPC cement, 40 bags", kind: "goods", code: "5010" },
    { text: "SRC cement, 25 bags", kind: "goods", code: "5010" },
    { text: "Bricks, 4,000", kind: "goods", code: "5020" },
    { text: "Sand, 1 trolley", kind: "goods", code: "5020" },
    { text: "Crush, 1 trolley", kind: "goods", code: "5020" },
    { text: "Wire nails, 5 kg", kind: "goods", code: "6010" },
    { text: "Concrete mixer hire, 1 week", kind: "hire", code: "5050" },
    { text: "Wiring, 38 points", kind: "work", code: "5040" },
    { text: "Wiring, 2 main switch boxes", kind: "work", code: "5040" },
    { text: "Wiring, main cable", kind: "work", code: "5040" },
    { text: "Plumbing, 3 bathrooms", kind: "work", code: "5040" },
    { text: "Plumbing, kitchen sink and geyser connection", kind: "work", code: "5040" },
    { text: "Scaffolding hire, November 2026", kind: "hire", code: "5050" },
    { text: "Crew labour: mason, 6 days", kind: "work", code: "5030" },
    { text: "Crew labour: helper, 4 days", kind: "work", code: "5030" },
    { text: "Binding wire, 10 kg", kind: "goods", code: "5010" },
    { text: "Steel bars, 380 kg", kind: "goods", code: "5010" },
    { text: "Blocks, 600", kind: "goods", code: "5020" },
    { text: "Gravel, 2 trolleys", kind: "goods", code: "5020" },
    { text: "Electrical work, 2 rooms", kind: "work", code: "5040" },
    { text: "Plumbing work", kind: "work", code: "5040" },
    { text: "Tile fixing, 40 square metres", kind: "work", code: "5040" },
    { text: "Shuttering hire, 2 weeks", kind: "hire", code: "5050" },
    { text: "Building approval fee", kind: "fee", code: "5060" },
    { text: "Map fee", kind: "fee", code: "5060" },
    { text: "Inspection fee", kind: "fee", code: "5060" },
    { text: "Water connection fee", kind: "fee", code: "5060" },
    { text: "Nails, 2 kg", kind: "goods", code: "6010" },
    { text: "Stationery, 3 packs", kind: "goods", code: "6020" },
    { text: "Office stationery", kind: "goods", code: "6020" },
  ];
  for (const item of MAPPED) {
    it(`maps "${item.text}" on a ${item.kind} paper to ${item.code}`, () => {
      const result = categoryOfItem(item.text, item.kind);
      expect(result.code).toBe(item.code);
      expect(result.personal).toBeUndefined();
    });
  }

  // Section 8.2: the name part must END with a phrase. Each of these holds a
  // word of the table somewhere else, or holds no word of the table at all, so
  // it maps to nothing and becomes a question. "Stainless steel sink", "Sand
  // paper" and "Electrical cable" are named in SPEC.md itself. The last four
  // are the other items of the sample's cash memo and credit note.
  const DECOYS_ON_GOODS: string[] = [
    "Stainless steel sink",
    "Electrical cable, 2 coils",
    "Sand paper, 10 sheets",
    "Towel bar",
    "Floor tiles, 12 boxes",
    "Tile adhesive, 4 bags",
    "Paint, 20 litres",
    "Drill machine",
    "Cement mixer",
    "Polythene sheet, 20 m",
    "Cotton gloves, 8 pairs",
    "String, 4 rolls",
    "OPC cement returned, 4 bags",
  ];
  for (const text of DECOYS_ON_GOODS) {
    it(`maps "${text}" on a goods paper to nothing`, () => {
      const result = categoryOfItem(text, "goods");
      expect(result.code).toBeUndefined();
      expect(result.personal).toBeUndefined();
    });
  }

  // Section 8.2: the name part stops at the first comma, colon or digit. The
  // words after that point are not part of the name, even when they end with a
  // phrase of the table.
  const AFTER_THE_NAME: string[] = ["Gloves, for cement", "Delivery charge: sand", "Bucket 2 for cement"];
  for (const text of AFTER_THE_NAME) {
    it(`maps "${text}" on a goods paper to nothing, because the phrase comes after the name part`, () => {
      const result = categoryOfItem(text, "goods");
      expect(result.code).toBeUndefined();
      expect(result.personal).toBeUndefined();
    });
  }

  // Section 8.2: the paper must be of the kind the table shows. Wiring is a
  // phrase for a work paper only, cement for a goods paper only, and so on. A
  // credit note (money_back) and a paper that is not a bill have no row in the
  // table. "Wiring labour" ends with LABOUR, and the only labour phrase is "crew labour".
  const WRONG_KIND: { text: string; kind: PaperKind }[] = [
    { text: "Wiring, 38 points", kind: "goods" },
    { text: "Wiring labour", kind: "goods" },
    { text: "Wiring labour", kind: "work" },
    { text: "Electrical work, 2 rooms", kind: "goods" },
    { text: "Plumbing, 3 bathrooms", kind: "goods" },
    { text: "Crew labour: mason, 6 days", kind: "goods" },
    { text: "OPC cement, 40 bags", kind: "work" },
    { text: "Bricks, 4,000", kind: "hire" },
    { text: "Concrete mixer hire, 1 week", kind: "goods" },
    { text: "Scaffolding hire, November 2026", kind: "work" },
    { text: "Building approval fee", kind: "goods" },
    { text: "Wire nails, 5 kg", kind: "work" },
    { text: "Stationery, 3 packs", kind: "fee" },
    { text: "OPC cement returned, 4 bags", kind: "money_back" },
    { text: "OPC cement, 40 bags", kind: "money_back" },
    { text: "OPC cement, 40 bags", kind: "not_a_bill" },
  ];
  for (const item of WRONG_KIND) {
    it(`maps "${item.text}" on a ${item.kind} paper to nothing`, () => {
      const result = categoryOfItem(item.text, item.kind);
      expect(result.code).toBeUndefined();
      expect(result.personal).toBeUndefined();
    });
  }

  // Section 8.2, "Words that can be personal": a name part that ends with fuel,
  // diesel, petrol or transport gets no category, and the desk asks what it was
  // for. API.md: the result says which kind of word it was, "fuel" or
  // "transport". "Diesel" is the one item on the sample's pump slip. "Sand
  // transport" ends with TRANSPORT, not with SAND.
  const PERSONAL: { text: string; personal: "fuel" | "transport" }[] = [
    { text: "Diesel", personal: "fuel" },
    { text: "Petrol, 20 litres", personal: "fuel" },
    { text: "Fuel", personal: "fuel" },
    { text: "Generator fuel", personal: "fuel" },
    { text: "Transport, 2 trips", personal: "transport" },
    { text: "Sand transport", personal: "transport" },
  ];
  for (const item of PERSONAL) {
    it(`gives "${item.text}" no category and marks it as a word that can be personal (${item.personal})`, () => {
      const result = categoryOfItem(item.text, "goods");
      expect(result.code).toBeUndefined();
      expect(result.personal).toBe(item.personal);
    });
  }
});

// ---------------------------------------------------------------- section 8.1: the bank-words rows

describe("SPEC 8.1: the bank-words rows", () => {
  // Section 8.1: the first row whose phrase is present, as whole tokens in
  // order, and whose direction fits, wins. A payee's name is never a row. Each
  // of the twenty sample lines was checked against the ten rows by hand: ten
  // lines fit one row each, and the other ten hold no phrase of the table.
  for (const line of SAMPLE_BANK_LINES) {
    const claim =
      line.bankWordsRow === undefined
        ? `${line.id}: gives no row to "${line.words}"`
        : `${line.id}: gives row ${line.bankWordsRow} to "${line.words}" (money ${line.direction})`;
    it(claim, () => {
      expect(matchedRow(line.words, line.direction)).toBe(line.bankWordsRow);
    });
  }

  // Section 8.1: the direction must fit. Each sample line that fits a row holds
  // no phrase of a row for the other direction, so with the money going the
  // other way it fits no row at all.
  for (const line of SAMPLE_BANK_LINES) {
    if (line.bankWordsRow === undefined) continue;
    const otherWay: Direction = line.direction === "out" ? "in" : "out";
    it(`${line.id}: gives no row to "${line.words}" when the money goes the other way (money ${otherWay})`, () => {
      expect(matchedRow(line.words, otherWay)).toBeUndefined();
    });
  }

  // Section 8.1: several rows have more than one phrase. These are the phrases
  // the sample lines do not use.
  const OTHER_PHRASES: { words: string; direction: Direction; row: string }[] = [
    { words: "PHONE BILL NOVEMBER", direction: "out", row: "BW2" },
    { words: "MAP FEE PLOT 7", direction: "out", row: "BW3" },
    { words: "INSPECTION FEE HOUSE 2", direction: "out", row: "BW3" },
    { words: "GAS CONNECTION FEE PLOT 19", direction: "out", row: "BW3" },
    { words: "INSTALMENT HOUSE 2", direction: "in", row: "BW5" },
    { words: "LABOUR CONTRACTOR WEEK 47", direction: "out", row: "BW7" },
    { words: "CASH WITHDRAWAL BRANCH", direction: "out", row: "BW9" },
    { words: "ATM 0042", direction: "out", row: "BW9" },
    { words: "REFUND", direction: "in", row: "BW10" },
  ];
  for (const line of OTHER_PHRASES) {
    it(`gives row ${line.row} to "${line.words}" (money ${line.direction})`, () => {
      expect(matchedRow(line.words, line.direction)).toBe(line.row);
    });
  }

  // Section 8.1: a phrase is matched on whole tokens, in order, as one phrase.
  // A longer word is not the token, tokens in another order are not the phrase,
  // and a token in the middle breaks the phrase. One word of a phrase is not the phrase.
  const NO_ROW: { words: string; direction: Direction; why: string }[] = [
    { words: "ATMOSPHERE CAFE", direction: "out", why: "ATMOSPHERE is not the token ATM" },
    { words: "REFUNDABLE DEPOSIT", direction: "in", why: "REFUNDABLE is not the token REFUND" },
    { words: "REFUNDABLE DEPOSIT", direction: "out", why: "REFUNDABLE is not the token REFUND" },
    { words: "OFFICE RENTAL DECEMBER", direction: "out", why: "RENTAL is not the token RENT" },
    { words: "RENT OFFICE DECEMBER", direction: "out", why: "the tokens are in another order" },
    { words: "OFFICE SPACE RENT", direction: "out", why: "another token sits inside the phrase" },
    { words: "MOBILE TOP UP", direction: "out", why: "MOBILE alone is not the phrase MOBILE BILL" },
    { words: "DEPOSIT HOUSE 3", direction: "in", why: "DEPOSIT alone is not the phrase DEPOSIT FROM CLIENT" },
  ];
  for (const line of NO_ROW) {
    it(`gives no row to "${line.words}" (money ${line.direction}), because ${line.why}`, () => {
      expect(matchedRow(line.words, line.direction)).toBeUndefined();
    });
  }

  // Section 8.1: "The first row whose phrase is present and whose direction fits
  // wins." OFFICE RENT (BW1) comes before MOBILE BILL (BW2), ADVANCE TO (BW6)
  // before CREW CONTRACTOR (BW7), and CLIENT PAYMENT (BW5) before REFUND (BW10).
  it("takes the first row of the table when two phrases are present", () => {
    expect(matchedRow("OFFICE RENT AND MOBILE BILL", "out")).toBe("BW1");
    expect(matchedRow("ADVANCE TO CREW CONTRACTOR", "out")).toBe("BW6");
    expect(matchedRow("CLIENT PAYMENT REFUND", "in")).toBe("BW5");
  });

  // Section 8.1: a row whose direction does not fit is skipped. OFFICE RENT
  // (BW1) is for money out, so with money in the first row that fits is REFUND (BW10).
  it("skips a row whose direction does not fit and takes the next row that does", () => {
    expect(matchedRow("OFFICE RENT REFUND", "in")).toBe("BW10");
  });

  // Section 8.1 with section 6: the match is on tokens, and tokens are upper
  // case and split on punctuation. So lower case, a comma or a hyphen changes nothing.
  it("matches a phrase written in lower case or with punctuation", () => {
    expect(matchedRow("Office rent, December", "out")).toBe("BW1");
    expect(matchedRow("MOBILE-BILL NOV", "out")).toBe("BW2");
  });
});
