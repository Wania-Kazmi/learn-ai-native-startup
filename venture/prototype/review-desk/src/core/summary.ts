// Money by site, and money out by what it rests on. SPEC.md section 11.
//
// Built from the result only. Every unit of money lands in exactly one group.
// A payment whose site is still a question goes to "Site not known yet": it is
// never spread across houses and never left out of a total.
import type { BasisClass, BasisGroup, MoneyGroup, Payment, SiteSummary, WeekInput } from "./types.ts";

export const UNKNOWN = "unknown";

/** The group a payment's money belongs to. */
export function siteKey(payment: Payment): string {
  if (payment.site.state !== "supported") return UNKNOWN;
  const value = payment.site.value;
  return value.kind === "site" ? value.siteId : value.kind;
}

/** The category a payment's money belongs to: a code, "none", or "unknown" while it is a question. */
export function categoryKey(payment: Payment): string {
  if (payment.category.state !== "supported") return UNKNOWN;
  return payment.category.value.kind === "code" ? payment.category.value.code : "none";
}

export const BASIS_LABELS: Record<BasisClass, string> = {
  paper: "With a paper",
  message: "With a message",
  bank: "The bank's words only",
  answer: "Your answer only",
  nothing: "Nothing yet",
};

export function summarize(input: WeekInput, payments: Payment[]): SiteSummary {
  const groups: MoneyGroup[] = [
    ...input.profile.sites.map((site) => ({ key: site.id, label: site.name })),
    { key: "shared", label: "Shared between sites" },
    { key: "office", label: "Office" },
    { key: "not_a_site_cost", label: "Not a site cost" },
    { key: UNKNOWN, label: "Site not known yet" },
  ].map((g) => ({ ...g, outMinor: 0, inMinor: 0, outByCategory: {}, lineIds: [] }));

  const byBasis: BasisGroup[] = (Object.keys(BASIS_LABELS) as BasisClass[]).map((key) => ({ key, label: BASIS_LABELS[key], outMinor: 0, lineIds: [] }));

  let outMinor = 0;
  let inMinor = 0;
  for (const payment of payments) {
    const group = groups.find((g) => g.key === siteKey(payment))!;
    group.lineIds.push(payment.line.id);
    if (payment.line.direction === "out") {
      outMinor += payment.line.amountMinor;
      group.outMinor += payment.line.amountMinor;
      const category = categoryKey(payment);
      group.outByCategory[category] = (group.outByCategory[category] ?? 0) + payment.line.amountMinor;
      const basis = byBasis.find((b) => b.key === payment.basisClass)!;
      basis.outMinor += payment.line.amountMinor;
      basis.lineIds.push(payment.line.id);
    } else {
      inMinor += payment.line.amountMinor;
      group.inMinor += payment.line.amountMinor;
    }
  }
  return { groups, byBasis, outMinor, inMinor };
}
