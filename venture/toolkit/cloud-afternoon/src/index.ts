// Step 5's practice Worker: three routes on made-up data.
//   /hello              a plain answer
//   /count/<company>    adds one to that company's counter, kept in its own Durable Object
//   /rows               reads the Neon notes table as the company in the x-company-id header
//
// Toolkit only: here a company comes from the URL or a test header, which any caller can set.
// From step 20 on, the company always comes from the signed-in user, never from the request.
import { DurableObject } from "cloudflare:workers";
import { readNotes } from "./notes";

// One object per company. The object's name ("company:<company>") decides which object a
// request reaches, so it decides whose counter changes: the same name always reaches the
// same object, and no other object can read its storage.
// cloudflare.config.ts declares this class (SQLite storage), and the Worker reaches it as
// ctx.exports.CompanyCounter.
export class CompanyCounter extends DurableObject<Env> {
	async increment(): Promise<number> {
		// Kept in storage, not in a field: an idle object leaves memory and its fields are lost.
		// The object handles one storage step at a time, so two requests can't lose an increment.
		const count = ((await this.ctx.storage.get<number>("count")) ?? 0) + 1;
		await this.ctx.storage.put("count", count);
		return count;
	}
}

// Made-up company ids only, such as "shop-a": lower-case letters, digits and dashes.
const COMPANY_ID = /^[a-z0-9-]{1,40}$/;

function json(body: unknown, status = 200): Response {
	return Response.json(body, { status });
}

export default {
	async fetch(request, env, ctx): Promise<Response> {
		const url = new URL(request.url);

		if (url.pathname === "/hello") {
			return new Response("Hello from ledger-desk-toolkit\n");
		}

		const countMatch = url.pathname.match(/^\/count\/([^/]+)$/);
		if (countMatch) {
			let company: string;
			try {
				company = decodeURIComponent(countMatch[1]);
			} catch {
				return json({ error: "bad company id" }, 400);
			}
			if (!COMPANY_ID.test(company)) {
				return json({ error: "bad company id" }, 400);
			}
			const count = await ctx.exports.CompanyCounter.getByName(`company:${company}`).increment();
			return json({ company, count });
		}

		if (url.pathname === "/rows") {
			const company = request.headers.get("x-company-id");
			if (company === null || !COMPANY_ID.test(company)) {
				return json({ error: "send a made-up company id in the x-company-id header" }, 400);
			}
			const askFor = url.searchParams.get("company") ?? undefined;
			if (askFor !== undefined && !COMPANY_ID.test(askFor)) {
				return json({ error: "bad company id to ask for" }, 400);
			}
			try {
				const rows = await readNotes(env.DATABASE_URL, company, askFor);
				return json({ company, asked_for: askFor ?? null, rows });
			} catch (error) {
				// Log only the kind of error, never the message: it could name the database host.
				const code = (error as { code?: string }).code ?? (error as Error).name;
				console.error("rows query failed", code);
				return json({ error: "the database query failed" }, 500);
			}
		}

		return json({ error: "not found" }, 404);
	},
} satisfies ExportedHandler<Env>;
