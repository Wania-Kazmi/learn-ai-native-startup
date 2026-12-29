// The word an open page sends with each request, worked out from the session's person and company
// (spec.md, section 13.3). It only confirms, and never chooses, the company: a request whose word isn't
// the session's is refused, so a page left open on one company can't send into another, picked since in
// another tab. The page's API reads it (src/tenant.ts), and from step 21 so does the person's agreement
// to let an AI app in (src/auth.ts).
import { sha256Hex } from "./week/canonical";

export const PAGE_HEADER = "x-ledger-desk-page";
export const pageOf = (userId: string, company: string) => sha256Hex(`${userId} ${company}`).slice(0, 32);
