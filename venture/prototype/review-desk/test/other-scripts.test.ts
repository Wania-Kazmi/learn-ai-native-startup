// Names written in letters other than A to Z (SPEC.md, section 6: a name is split on anything that isn't
// a letter or a digit). My co-founder's tests, from its review of 31 December 2026: the code knew only
// the letters A to Z, so two payees whose names share one English word looked like the same payee.
// Every name here is made up.
import { describe, expect, it } from "vitest";
import { nameTokens, namesAgree, sitesNamed, tokens } from "../src/core/text.ts";
import { findWords } from "../src/core/values.ts";
import { decodeBankFile } from "../src/screens/views/start.ts";

// Two made-up suppliers: "Test Steel" and "Sample Steel", with the first word in Urdu letters.
const FIRST = "ٹیسٹ Steel";
const SECOND = "نمونہ Steel";

describe("a name in letters other than A to Z", () => {
  it("never agrees with another name because of the one word they share", () => {
    expect(namesAgree(FIRST, SECOND)).toBe("differ");
    expect(namesAgree("Müller Steel", "Möller Steel")).toBe("differ");
    expect(namesAgree(FIRST, FIRST)).toBe("agree");
    expect(namesAgree("MÜLLER STEEL INV 2231", "Müller Steel")).toBe("agree");
    // The same name typed with its marks apart is still the same name.
    expect(namesAgree("Mu\u0308ller", "Müller")).toBe("agree");
  });

  it("keeps its words, and leaves out numbers in any digits", () => {
    expect(tokens(FIRST)).toEqual(["ٹیسٹ", "STEEL"]);
    expect(nameTokens("نمونہ ۲۲۳۱")).toEqual(["نمونہ"]);
  });

  it("is quoted from the bank's own words, letter for letter", () => {
    expect(findWords("TRANSFER müller steel 12", "Müller Steel")).toBe("müller steel");
    expect(findWords("Transfer نمونہ ٹریڈرز 12", "نمونہ ٹریڈرز")).toBe("نمونہ ٹریڈرز");
    // Never a piece of a longer word.
    expect(findWords("SITEÉ 3", "SITE")).toBeUndefined();
  });

  it("asks about a house number in other digits, since it fits no house by itself", () => {
    const sites = [{ id: "s1", names: ["House 3"] }] as unknown as Parameters<typeof sitesNamed>[1];
    expect(sitesNamed("Sand for House 3", sites)).toEqual({ siteIds: ["s1"], unknownWords: [] });
    expect(sitesNamed("Sand for House ۳", sites)).toEqual({ siteIds: [], unknownWords: ["HOUSE ۳"] });
  });
});

describe("a bank file that isn't in UTF-8", () => {
  it("is refused: read anyway, a payee's name would lose its letters", () => {
    const rows = "Date,Description,Debit,Credit\n2026-12-14,Müller Steel,100.00,\n";
    expect(decodeBankFile(new TextEncoder().encode(rows))).toBe(rows);
    // The same file as Excel on Windows saves it: one byte for the u with its two dots.
    const windows = Uint8Array.from([...rows].map((letter) => letter.charCodeAt(0)));
    expect(decodeBankFile(windows)).toBeNull();
  });
});
