// Small helpers for the values a field can hold: how to write them in words,
// how to compare them, and what a field rests on.
import { ruleById } from "./rules.ts";
import type { Basis, CategoryValue, Evidence, Profile, Role, SiteValue, Supported } from "./types.ts";

export function siteText(value: SiteValue, profile: Profile): string {
  switch (value.kind) {
    case "site":
      return profile.sites.find((site) => site.id === value.siteId)?.name ?? value.siteId;
    case "office":
      return "Office";
    case "not_a_site_cost":
      return "Not a site cost";
    case "shared": {
      const names = value.siteIds.map((id) => profile.sites.find((site) => site.id === id)?.name ?? id);
      return names.length > 0 ? `Shared between sites: ${names.join(" and ")}` : "Shared between sites";
    }
  }
}

export function categoryText(value: CategoryValue, profile: Profile): string {
  if (value.kind === "none") return "None of these";
  const category = profile.categories.find((c) => c.code === value.code);
  return category ? `${category.code} ${category.name}` : value.code;
}

/** A site with every name people use for it: "House 3 (Plot 14)". */
export function siteLabel(siteId: string, profile: Profile): string {
  const site = profile.sites.find((s) => s.id === siteId);
  if (!site) return siteId;
  const others = site.names.filter((name) => name !== site.name);
  return others.length > 0 ? `${site.name} (${others.join(", ")})` : site.name;
}

export function sameSite(a: SiteValue, b: SiteValue): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === "site" && b.kind === "site") return a.siteId === b.siteId;
  if (a.kind === "shared" && b.kind === "shared") {
    return a.siteIds.length === b.siteIds.length && [...a.siteIds].sort().every((id, i) => id === [...b.siteIds].sort()[i]);
  }
  return true;
}

export function sameCategory(a: CategoryValue, b: CategoryValue): boolean {
  if (a.kind !== b.kind) return false;
  return a.kind === "code" && b.kind === "code" ? a.code === b.code : true;
}

const ROLE_WORDS: Record<Role, string> = {
  owner: "owner",
  site_supervisor: "site supervisor",
  office: "office",
  supplier: "supplier",
  labour_contractor: "labour contractor",
  client: "client",
  other: "sender",
};
export const roleWords = (role: Role): string => ROLE_WORDS[role];

/** What a field rests on, in one word. A paper outranks a message, which outranks the bank's words. */
export function basisOf(by: "desk" | "builder" | "reviewer", evidence: Evidence[]): Basis {
  if (by === "reviewer") return "reviewer";
  if (by === "builder") return "answer";
  if (evidence.some((e) => e.kind === "receipt")) return "paper";
  if (evidence.some((e) => e.kind === "message")) return "message";
  return "bank";
}

/** True when any rule the field rests on has not been checked by an accountant. */
export const isDraft = (ruleIds: string[]): boolean => ruleIds.some((id) => ruleById(id)?.draft ?? true);

export function supported<V>(
  value: V,
  text: string,
  ruleIds: string[],
  evidence: Evidence[],
  why: string,
  by: "desk" | "builder" | "reviewer" = "desk",
): Supported<V> {
  return { state: "supported", value, text, ruleIds, draft: isDraft(ruleIds), evidence, why, by, basis: basisOf(by, evidence), accepted: false };
}

/** Finds a name inside a text and returns the words exactly as the text has them. */
export function findWords(source: string, name: string): string | undefined {
  // The name's words are letters and digits only, in any script, so they need no escaping.
  const parts = name.split(/[^\p{L}\p{M}\p{N}]+/u).filter((part) => part.length > 0);
  if (parts.length === 0) return undefined;
  const pattern = new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])${parts.join("[^\\p{L}\\p{M}\\p{N}]+")}(?![\\p{L}\\p{M}\\p{N}])`, "iu");
  return pattern.exec(source)?.[0];
}

/** The words a piece of evidence shows. A "follows" link shows none of its own. */
export const quoteOf = (evidence: Evidence): string => (evidence.kind === "follows" ? "" : evidence.quote);
