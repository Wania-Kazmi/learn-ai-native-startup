// When the desk fills a field, and when it leaves it open. SPEC.md section 8.5.
//
// This file holds only the desk's own rules. It never sees an answer or a
// reviewer's mark: those are laid on top later, in desk.ts. A field comes back
// either supported (a value, a rule, quoted evidence) or open, with the cause,
// so the right question can be asked.
import { formatMoney } from "./money.ts";
import { paperName, trusted } from "./readings.ts";
import { AMOUNT_DIFFERS, categoryOfItem, matchBankWords, type MatchedRow } from "./rules.ts";
import { referencesAgree, sitesNamed } from "./text.ts";
import { canSupport, type TieResult } from "./ties.ts";
import { categoryText, findWords, quoteOf, roleWords, siteText, supported } from "./values.ts";
import type { BankLine, CategoryValue, Evidence, LineKind, Profile, ReceiptReading, SiteValue, Supported } from "./types.ts";
import { pair, type LinkResult } from "./link.ts";
import type { MessageView, View } from "./view.ts";

/** Why an open field is open. It decides which question the builder gets. */
export type OpenCause =
  | { type: "none" }
  | { type: "unknown_site"; word: string }
  | { type: "unsure_site"; receiptId: string; seen: string }
  | { type: "many_sites" }
  | { type: "conflict"; choices: { id: string; label: string }[] }
  | { type: "personal"; topic: "fuel" | "transport" | "phone" }
  | { type: "client_money" }
  | { type: "refund_for" }
  | { type: "follows"; lineId: string }
  | { type: "cash" }
  | { type: "owner" };

/** One thing that names a site for a line, with the words it shows. */
export interface SiteSource {
  /** "Hire slip 2290", "The site supervisor's message", "The bank's words". */
  label: string;
  evidence: Evidence[];
  /** Site ids, and "office" for office rent. */
  keys: string[];
  unknownWords: string[];
  isPaper: boolean;
}

export interface DeskLine {
  line: BankLine;
  kind: LineKind;
  receiptIds: string[];
  linkedBy?: "desk" | "builder" | "reviewer";
  messageIds: string[];
  for: Supported<string> | null;
  site: Supported<SiteValue> | null;
  category: Supported<CategoryValue> | null;
  /** For each open field: why it is open. */
  cause: { for: OpenCause; site: OpenCause; category: OpenCause };
  siteSources: SiteSource[];
  /** A refund: the purchase line the desk's rule says it follows. */
  follows?: string;
  notices: string[];
  accountantNotes: string[];
}

const NONE: OpenCause = { type: "none" };

// ---------------------------------------------------------------- What for

function decideFor(
  line: BankLine,
  matched: MatchedRow | undefined,
  receipts: ReceiptReading[],
  messages: MessageView[],
): Supported<string> | null {
  const ruleIds: string[] = [];
  const evidence: Evidence[] = [];
  const reasons: string[] = [];
  let text: string | undefined;

  const withItems = receipts.filter((r) => (trusted(r.items) ?? []).length > 0);
  if (withItems.length > 0) {
    const all = withItems.flatMap((r) => trusted(r.items)!.map((item) => ({ receiptId: r.id, text: item.text })));
    const shown = all.slice(0, 3);
    text = shown.map((item) => item.text).join("; ") + (all.length > 3 ? `; + ${all.length - 3} more` : "");
    ruleIds.push("FOR-R");
    for (const item of shown) evidence.push({ kind: "receipt", receiptId: item.receiptId, quote: item.text });
    // A credit note lists what went back, not what was bought.
    const what = withItems.every((r) => trusted(r.kind) === "money_back") ? "what was returned" : "what was bought";
    reasons.push(`${withItems.map(paperName).join(" and ")} ${withItems.length === 1 ? "lists" : "list"} ${what}.`);
  }

  for (const mv of messages) {
    for (const fact of mv.facts.filter((f) => f.kind === "what")) {
      text ??= fact.quote;
      if (!ruleIds.includes("FOR-M")) ruleIds.push("FOR-M");
      evidence.push({ kind: "message", messageId: mv.message.id, quote: fact.quote });
      if (ruleIds[0] === "FOR-M") reasons.push(`The ${roleWords(mv.message.role)}'s message says "${fact.quote}".`);
    }
  }

  if (matched?.forText) {
    const quote = findWords(line.words, matched.matched) ?? matched.matched;
    text ??= matched.forText;
    ruleIds.push("FOR-B");
    evidence.push({ kind: "bank", lineId: line.id, quote });
    if (ruleIds[0] === "FOR-B") reasons.push(`The bank's words say "${quote}".`);
  }

  return text === undefined ? null : supported(text, text, ruleIds, evidence, reasons.join(" "));
}

// ---------------------------------------------------------------- Site

function siteSources(
  profile: Profile,
  line: BankLine,
  matched: MatchedRow | undefined,
  receipts: ReceiptReading[],
  messages: MessageView[],
  useBank: boolean,
): SiteSource[] {
  const sources: SiteSource[] = [];

  if (useBank) {
    const named = sitesNamed(line.words, profile.sites);
    const keys = [...named.siteIds];
    const evidence: Evidence[] = [];
    for (const id of named.siteIds) {
      const site = profile.sites.find((s) => s.id === id)!;
      const quote = site.names.map((name) => findWords(line.words, name)).find((found) => found !== undefined);
      if (quote) evidence.push({ kind: "bank", lineId: line.id, quote });
    }
    if (matched?.site?.kind === "office") {
      keys.push("office");
      evidence.push({ kind: "bank", lineId: line.id, quote: findWords(line.words, matched.matched) ?? matched.matched });
    }
    if (keys.length > 0 || named.unknownWords.length > 0) {
      sources.push({ label: "The bank's words", evidence, keys, unknownWords: named.unknownWords, isPaper: false });
    }
  }

  for (const reading of receipts) {
    const phrases = trusted(reading.sites) ?? [];
    const keys: string[] = [];
    const unknownWords: string[] = [];
    const evidence: Evidence[] = [];
    for (const phrase of phrases) {
      const named = sitesNamed(phrase, profile.sites);
      for (const id of named.siteIds) if (!keys.includes(id)) keys.push(id);
      unknownWords.push(...named.unknownWords);
      if (named.siteIds.length > 0) evidence.push({ kind: "receipt", receiptId: reading.id, quote: phrase });
    }
    if (keys.length > 0 || unknownWords.length > 0) sources.push({ label: paperName(reading), evidence, keys, unknownWords, isPaper: true });
  }

  for (const mv of messages) {
    const keys: string[] = [];
    const unknownWords: string[] = [];
    const evidence: Evidence[] = [];
    for (const fact of mv.facts.filter((f) => f.kind === "site")) {
      const named = sitesNamed(fact.quote, profile.sites);
      for (const id of named.siteIds) if (!keys.includes(id)) keys.push(id);
      unknownWords.push(...named.unknownWords);
      if (named.siteIds.length > 0) evidence.push({ kind: "message", messageId: mv.message.id, quote: fact.quote });
    }
    if (keys.length > 0 || unknownWords.length > 0) {
      sources.push({ label: `The ${roleWords(mv.message.role)}'s message`, evidence, keys, unknownWords, isPaper: false });
    }
  }
  return sources;
}

const sameKeys = (a: string[], b: string[]): boolean => a.length === b.length && a.every((key) => b.includes(key));

function decideSite(
  profile: Profile,
  sources: SiteSource[],
  receipts: ReceiptReading[],
): { field: Supported<SiteValue> | null; cause: OpenCause } {
  const unknown = sources.flatMap((s) => s.unknownWords)[0];
  if (unknown !== undefined) return { field: null, cause: { type: "unknown_site", word: unknown } };

  const named = sources.filter((s) => s.keys.length > 0);
  if (named.length === 0) {
    // A paper may name a site in words that could not be read. Say so in the question; never finish them.
    const unsure = receipts.find((r) => (r.sites.state === "unsure" || r.sites.state === "unreadable") && r.sites.value !== null);
    if (unsure) return { field: null, cause: { type: "unsure_site", receiptId: unsure.id, seen: (unsure.sites.value ?? []).join(", ") } };
    return { field: null, cause: NONE };
  }

  const order = (keys: string[]): string[] => [...profile.sites.map((s) => s.id), "office"].filter((key) => keys.includes(key));
  const first = named[0]!;
  if (named.every((s) => sameKeys(s.keys, first.keys))) {
    const evidence = named.flatMap((s) => s.evidence);
    const says = named.map((s) => `${s.label} ${s.label.endsWith("words") ? "say" : "says"} "${s.evidence[0] ? quoteOf(s.evidence[0]) : ""}".`).join(" ");
    if (first.keys.length === 1) {
      const key = first.keys[0]!;
      const value: SiteValue = key === "office" ? { kind: "office" } : { kind: "site", siteId: key };
      const ruleIds = [...new Set(named.map((s) => (s.isPaper ? "SITE-R" : s.evidence[0]?.kind === "message" ? "SITE-M" : key === "office" ? "SITE-N" : "SITE-B")))];
      return { field: supported(value, siteText(value, profile), ruleIds, evidence, says), cause: NONE };
    }
    if (named.some((s) => s.isPaper) && !first.keys.includes("office")) {
      const value: SiteValue = { kind: "shared", siteIds: order(first.keys) };
      // A shared site rests on more than one name, so quote every name each source gives, not only its first.
      const quoted = (s: (typeof named)[number]): string => {
        const quotes = [...new Set(s.evidence.map((e) => `"${quoteOf(e)}"`))];
        return quotes.length > 1 ? `${quotes.slice(0, -1).join(", ")} and ${quotes.at(-1)}` : (quotes[0] ?? '""');
      };
      const saysAll = named.map((s) => `${s.label} ${s.label.endsWith("words") ? "say" : "says"} ${quoted(s)}.`).join(" ");
      const why = `${saysAll} That is more than one site, so it is shared. The desk does not split the amount.`;
      return { field: supported(value, siteText(value, profile), ["SITE-S"], evidence, why), cause: NONE };
    }
    return { field: null, cause: { type: "many_sites" } };
  }

  // The sources disagree: offer every site any of them names, and never pick.
  const all = order([...new Set(named.flatMap((s) => s.keys))]);
  const choices = all.map((key) => {
    const value: SiteValue = key === "office" ? { kind: "office" } : { kind: "site", siteId: key };
    return { id: key === "office" ? "office" : `site:${key}`, label: siteText(value, profile) };
  });
  return { field: null, cause: { type: "conflict", choices } };
}

// ---------------------------------------------------------------- Category

function decideCategory(
  profile: Profile,
  line: BankLine,
  matched: MatchedRow | undefined,
  receipts: ReceiptReading[],
  useBank: boolean,
): { field: Supported<CategoryValue> | null; cause: OpenCause } {
  if (useBank && matched?.personal === "phone") return { field: null, cause: { type: "personal", topic: "phone" } };

  type Found = { code: string; ruleId: string; evidence: Evidence[]; why: string };
  const found: Found[] = [];
  let personal: "fuel" | "transport" | undefined;

  // CAT-I: every item of every linked paper belongs to the same category.
  const withItems = receipts.filter((r) => trusted(r.kind) !== null && (trusted(r.items) ?? []).length > 0);
  if (receipts.length > 0 && withItems.length === receipts.length) {
    const mapped = withItems.flatMap((r) =>
      trusted(r.items)!.map((item) => ({ receiptId: r.id, text: item.text, ...categoryOfItem(item.text, trusted(r.kind)!) })),
    );
    personal = mapped.find((m) => m.personal)?.personal;
    const codes = [...new Set(mapped.map((m) => m.code))];
    if (!personal && codes.length === 1 && codes[0] !== undefined) {
      const itemCode = codes[0];
      const seen = new Set<string>();
      const evidence: Evidence[] = [];
      for (const m of mapped) {
        if (seen.has(`${m.receiptId}|${m.text}`)) continue;
        seen.add(`${m.receiptId}|${m.text}`);
        evidence.push({ kind: "receipt", receiptId: m.receiptId, quote: m.text });
      }
      const phrases = [...new Set(mapped.map((m) => m.phrase))].join(", ");
      found.push({ code: itemCode, ruleId: "CAT-I", evidence, why: `Your list puts ${phrases} in ${categoryText({ kind: "code", code: itemCode }, profile)}.` });
    }
  }

  // CAT-B: the bank's own words state the purpose.
  if (useBank && matched?.category) {
    const quote = findWords(line.words, matched.matched) ?? matched.matched;
    found.push({
      code: matched.category,
      ruleId: "CAT-B",
      evidence: [{ kind: "bank", lineId: line.id, quote }],
      why: `The bank's words say "${quote}". Your list puts that in ${categoryText({ kind: "code", code: matched.category }, profile)}.`,
    });
  }

  const codes = [...new Set(found.map((f) => f.code))];
  if (codes.length === 1) {
    const value: CategoryValue = { kind: "code", code: codes[0]! };
    return {
      field: supported(
        value,
        categoryText(value, profile),
        found.map((f) => f.ruleId),
        found.flatMap((f) => f.evidence),
        found.map((f) => f.why).join(" "),
      ),
      cause: NONE,
    };
  }
  if (codes.length >= 2) {
    const choices = profile.categories
      .filter((c) => codes.includes(c.code))
      .map((c) => ({ id: `code:${c.code}`, label: categoryText({ kind: "code", code: c.code }, profile) }));
    return { field: null, cause: { type: "conflict", choices } };
  }
  if (personal) return { field: null, cause: { type: "personal", topic: personal } };
  return { field: null, cause: NONE };
}

// ---------------------------------------------------------------- every line

export function decideFields(view: View, links: LinkResult, ties: TieResult): DeskLine[] {
  const { profile } = view.input;
  const lines = view.input.bank.lines;
  const out: DeskLine[] = [];

  for (const line of lines) {
    const kind = links.kinds.get(line.id) ?? "ordinary";
    const useBank = !view.setAside.has(line.id);
    const matched = useBank ? matchBankWords(line) : undefined;
    const linked = links.linked.get(line.id);
    const receiptIds = linked?.receiptIds ?? [];
    const receipts = receiptIds.map((id) => view.receipts.get(id)).filter((r): r is ReceiptReading => r !== undefined);
    const messageIds = ties.tied.get(line.id) ?? [];
    const tiedMessages = messageIds.map((id) => view.messages.get(id)).filter((m): m is MessageView => m !== undefined);
    const supporting = tiedMessages.filter(canSupport);

    const desk: DeskLine = {
      line,
      kind,
      receiptIds,
      messageIds,
      for: null,
      site: null,
      category: null,
      cause: { for: NONE, site: NONE, category: NONE },
      siteSources: [],
      notices: [...line.notices],
      accountantNotes: [],
    };
    if (linked) desk.linkedBy = linked.by;

    if (kind === "owner_transfer") {
      // Only the owner knows. Nothing here can stand in for the owner's answer.
      desk.cause = { for: { type: "owner" }, site: { type: "owner" }, category: { type: "owner" } };
    } else if (kind === "cash_withdrawal") {
      desk.cause = { for: { type: "cash" }, site: { type: "cash" }, category: { type: "cash" } };
      if (receipts.length > 0) {
        // The builder said this cash paid a bill. Site and category now come from that bill alone.
        desk.siteSources = siteSources(profile, line, undefined, receipts, [], false);
        const site = decideSite(profile, desk.siteSources, receipts);
        const category = decideCategory(profile, line, undefined, receipts, false);
        desk.site = site.field;
        desk.category = category.field;
        desk.cause = { for: { type: "cash" }, site: site.cause, category: category.cause };
      }
    } else if (kind === "refund") {
      desk.for = decideFor(line, matched, receipts, []);
      // The refund rule: a credit note against invoice N follows the line that invoice N is linked to.
      const against = receipts.map((r) => trusted(r.againstNumber)).find((n) => n !== null);
      const purchases = !against
        ? []
        : lines.filter(
            (p) =>
              p.direction === "out" &&
              p.date <= line.date &&
              (links.linked.get(p.id)?.receiptIds ?? []).some((id) => referencesAgree(against, trusted(view.receipts.get(id)?.number ?? { value: null, state: "absent" })) === "agree"),
          );
      if (purchases.length === 1) {
        desk.follows = purchases[0]!.id;
        desk.cause.site = { type: "follows", lineId: purchases[0]!.id };
        desk.cause.category = { type: "follows", lineId: purchases[0]!.id };
        desk.accountantNotes.push(`A refund. It follows the purchase on line ${purchases[0]!.row}.`);
      } else {
        desk.cause.site = { type: "refund_for" };
        desk.cause.category = { type: "refund_for" };
      }
    } else {
      desk.for = decideFor(line, matched, receipts, supporting);
      desk.siteSources = siteSources(profile, line, matched, receipts, supporting, useBank);
      const site = decideSite(profile, desk.siteSources, receipts);
      desk.site = site.field;
      desk.cause.site = site.cause;
      if (site.field?.value.kind === "shared") desk.accountantNotes.push("The paper names more than one site. The desk did not split the amount between them.");
      if (kind === "client_money") {
        desk.cause.category = { type: "client_money" };
      } else {
        const category = decideCategory(profile, line, matched, receipts, useBank);
        desk.category = category.field;
        desk.cause.category = category.cause;
      }
    }

    // Things worth a look.
    for (const reading of receipts) {
      const total = trusted(reading.totalMinor);
      const balance = trusted(reading.balanceMinor);
      const paidBefore = trusted(reading.paidBeforeMinor);
      const reason = AMOUNT_DIFFERS.find((r) => r.id === links.differs.get(pair(line.id, reading.id)))?.reason;
      if (kind !== "cash_withdrawal" && total !== null && balance !== null && balance !== total && balance === line.amountMinor) {
        desk.notices.push(
          `${paperName(reading)} is for ${formatMoney(total)}. It says ${formatMoney(paidBefore ?? total - balance)} was paid before. This payment is the balance, ${formatMoney(balance)}.`,
        );
      } else if (kind !== "cash_withdrawal" && total !== null && (balance ?? total) !== line.amountMinor) {
        const said = reason ? ` The builder said: ${reason}.` : "";
        desk.notices.push(`${paperName(reading)} is for ${formatMoney(balance ?? total)}. The bank paid ${formatMoney(line.amountMinor)}.${said}`);
      }
    }
    for (const mv of tiedMessages) {
      if (mv.dropped.length > 0) desk.notices.push(`A reading quoted words that are not in message ${mv.message.id}. They were not used.`);
    }

    out.push(desk);
  }
  return out;
}
