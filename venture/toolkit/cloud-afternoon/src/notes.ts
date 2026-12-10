import { neon } from "@neondatabase/serverless";

export type Note = { company_id: string; body: string };

// Reads the notes table as one company, the way every query in the product will:
// the company is set with set_config(..., true) inside the same transaction as the read,
// so it ends with the transaction and can't leak into another request on a shared connection.
// The database's row-level security policy, not this code, decides which rows come back.
//
// company: the company to read as, or null to read with no company set (the tests use this
//   to prove that no company means no rows, not every row).
// askFor: an optional company whose rows the caller asks for by name, to prove that asking
//   for another company's rows returns nothing.
export async function readNotes(databaseUrl: string, company: string | null, askFor?: string): Promise<Note[]> {
	const sql = neon(databaseUrl);
	const read =
		askFor === undefined
			? sql`select company_id, body from notes order by company_id, body`
			: sql`select company_id, body from notes where company_id = ${askFor} order by body`;
	const queries =
		company === null ? [read] : [sql`select set_config('app.company_id', ${company}, true)`, read];
	const results = await sql.transaction(queries, { readOnly: true });
	return results[results.length - 1] as Note[];
}
