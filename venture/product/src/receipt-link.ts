// The receipt link (spec.md, section 14): a private link the connector gives a builder, because an AI
// app can't send a file. It is signed like the approval link (src/approval-link.ts), for its own
// purpose, so neither can stand in for the other. It names the company, the week and the builder who
// asked, and works for 15 minutes. Whoever holds it can add a receipt to that one week, and nothing
// else. My co-founder's draft of 29 December 2026.
import { z } from "zod";
import { signClaims, verifyClaims } from "./approval-link";

export const RECEIPT_LINK_MS = 15 * 60 * 1000;

const ReceiptClaims = z.strictObject({
	purpose: z.literal("add_receipt"),
	company: z.string().min(1),
	week: z.string().min(1),
	principal: z.string().min(1),
	expires: z.number().int(),
});
export type ReceiptClaims = z.infer<typeof ReceiptClaims>;

export const signReceiptLink = (secret: string, claims: ReceiptClaims) => signClaims(secret, claims);
export const verifyReceiptLink = (secret: string, token: string, now: number) => verifyClaims(ReceiptClaims, secret, token, now);
