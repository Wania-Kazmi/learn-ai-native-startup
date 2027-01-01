// Where Ledger Desk's parts run online: next to its database (spec.md, section 6). One question to Neon takes
// up to nine trips there and back, one after the other, so whatever asks it from far away answers slowly: on
// 1 January 2027, opening a week online took 13 seconds, with the week's object far from the database. My
// co-founder's default of that day, mine to confirm. Two parts aren't moved, and nobody waits for them: the
// bank feed's consumer and the hourly run start wherever Cloudflare starts them.

// Neon's region, where my records are kept, as Cloudflare names it. If the database ever moves, both lines
// in this file change with it.
export const DATABASE_REGION = "aws:ap-southeast-1";

// The place Cloudflare offers nearest to it, for the objects and the Workflows. It is a wish, not a promise,
// and it counts only for the call that makes one: Cloudflare moves none of them later today, so whatever was
// made before this went online stays where it is. An object keeps its data beside it, so this also decides
// where a week's conversation and a person's unsent answers are kept.
export const NEAR_THE_DATABASE = { locationHint: "apac-se" } as const;
