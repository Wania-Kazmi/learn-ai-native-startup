// How a person's AI app asks to be told of their weeks (docs/long-work.md; spec.md, section 16): MCP's Events (Beta),
// and the older draft of them that ChatGPT follows. My co-founder's draft of 2 January 2027.
//
// - Notices go only to an address the app gives. Nobody asks again and again for news: that would keep the database
//   awake day and night.
// - Whose wish it is comes from the sign-in: the company, the person and their app. None of them can be named here,
//   and neither can a week.
// - An address must be a public https one, and must prove that it wants these posts before anything is kept for it
//   (./deliver.ts). What is read here is its name only: where a name leads can't be seen from a Worker.
// - A wish lasts a day at most. For an app that can't renew its connection, it ends with that connection, within
//   the hour. The app asks again to keep it, and each time the sign-in is checked anew.
import { ProtocolError, ProtocolErrorCode } from "@modelcontextprotocol/server";
import { z } from "zod";
import type { RecordsEnv } from "../ledger/records";
import type { PersonRole } from "../roles";
import { canonicalJson, sha256Hex } from "../week/canonical";
import { standingOf, subscribersOf, unproved } from "./deliver";
import type { Moment } from "./moments";
import { mayBeTold, TOLD } from "./notices";
import type { Fields, Serve } from "./protocol";
import { MOST_PROOFS, MOST_WISHES } from "./subscribers";

// MCP's own numbers for what can go wrong with an event.
const NOT_FOUND = -32023;
const FORBIDDEN = -32024;
const TOO_MANY = -32025;
const UNSUPPORTED = -32026;
const ADDRESS_FAILED = -32027;
const refuse = (code: number, words: string, data?: Fields) => new ProtocolError(code, words, data);

const MINUTE = 60 * 1000;
// How long a wish lasts at most, and at least. The wish of an app that can't renew its connection ends when its
// access token does, whatever it asks for.
const MOST_MS = 24 * 60 * MINUTE;
const LEAST_MS = 5 * MINUTE;
const MOST_ADDRESS = 2048;

const Subscribe = z.object({
	arguments: z.strictObject({}).optional(),
	delivery: z.object({ url: z.string().max(MOST_ADDRESS), secret: z.string() }),
	ttlMs: z.number().int().positive().nullish(),
});
const Unsubscribe = z.object({ arguments: z.strictObject({}).optional(), delivery: z.object({ url: z.string().max(MOST_ADDRESS) }) });

// Names that lead nowhere public, whatever comes before them.
const NOT_PUBLIC = ["localhost", "local", "internal", "intranet", "lan", "home", "corp", "arpa", "test", "invalid", "onion"];

// The address as it will be used, or undefined when Ledger Desk won't post there: only a public name over https,
// never a number, a bare name, another port, a name and password, or Ledger Desk itself.
export function publicAddress(given: string, ourHost: string): string | undefined {
	if (!URL.canParse(given)) return undefined;
	const { protocol, hostname, port, username, password, href } = new URL(given);
	const labels = hostname.split(".");
	const last = labels.at(-1) ?? "";
	const named = labels.length > 1 && labels.every((label) => label !== "") && /^[a-z]/.test(last) && !NOT_PUBLIC.includes(last);
	return protocol === "https:" && port === "" && username === "" && password === "" && named && hostname !== ourHost && href.length <= MOST_ADDRESS ? href : undefined;
}

// A secret as Standard Webhooks writes one: 24 to 64 bytes in base64, after its mark.
export function isSecret(given: string): boolean {
	const base64 = given.startsWith("whsec_") ? given.slice("whsec_".length) : "";
	if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(base64)) return false;
	const bytes = Buffer.from(base64, "base64").length;
	return bytes >= 24 && bytes <= 64;
}

const schemaOf = (shape: z.ZodObject) => {
	const { $schema: _schema, ...rest } = z.toJSONSchema(shape) as Record<string, unknown>;
	return rest;
};

export interface Subscriber {
	readonly company: string;
	// The sign-in's own IDs for the person and for their AI app.
	readonly user: string;
	readonly app: string;
	readonly role: PersonRole;
	// When the access token the app sent ends.
	readonly connectedUntil: number;
}

export function serveEvents(serve: Serve, env: RecordsEnv, { company, user, app, role, connectedUntil }: Subscriber, ourHost: string): void {
	const momentIn = ({ name }: Fields): Moment => {
		if (typeof name !== "string" || !Object.hasOwn(TOLD, name)) throw refuse(NOT_FOUND, "There is no such event. Use events/list to see which there are.");
		return name as Moment;
	};
	// One wish for each person, app, address and moment of a company, so asking again changes the same one.
	const idOf = (name: Moment, url: string) => `sub_${sha256Hex(canonicalJson([company, user, app, url, name, {}])).slice(0, 32)}`;
	const noRoom = () => refuse(TOO_MANY, `You already have ${MOST_WISHES} wishes to be told, the most one person may have. End one first, in the AI app that asked for it.`, { limit: "subscriptions", max: MOST_WISHES });
	const addressIn = (given: string): string => {
		const url = publicAddress(given, ourHost);
		if (url === undefined) throw refuse(ProtocolErrorCode.InvalidParams, "The address must be a public https one, with a name, on the usual port.");
		return url;
	};

	serve("events/list", async () => ({
		resultType: "complete",
		events: (Object.keys(TOLD) as Moment[])
			.filter((name) => mayBeTold(role, name))
			.map((name) => ({
				name,
				title: TOLD[name].title,
				description: TOLD[name].description,
				delivery: ["webhook"],
				inputSchema: { type: "object", properties: {}, additionalProperties: false },
				payloadSchema: schemaOf(TOLD[name].payload),
			})),
	}));

	serve("events/subscribe", async (params) => {
		const name = momentIn(params);
		if (!mayBeTold(role, name)) throw refuse(FORBIDDEN, "Your role in the company isn't told of this.");
		if ((params.delivery as Fields | undefined)?.mode !== "webhook") throw refuse(UNSUPPORTED, "Ledger Desk tells of events by webhook only.");
		const given = Subscribe.safeParse(params);
		if (!given.success) throw refuse(ProtocolErrorCode.InvalidParams, "An event here takes no arguments, and needs an address, its secret and, if you like, for how long.");
		const { delivery, ttlMs } = given.data;
		const url = addressIn(delivery.url);
		if (!isSecret(delivery.secret)) throw refuse(ProtocolErrorCode.InvalidParams, "The secret must be whsec_ and 24 to 64 bytes in base64.");

		const wish = { id: idOf(name, url), user, app, name, url, secret: delivery.secret };
		const subscribers = subscribersOf(company);
		const begun = await subscribers.begin({ id: wish.id, user, secret: wish.secret });
		if (begun === "no-room") throw noRoom();
		if (begun === "too-many-proofs") throw refuse(TOO_MANY, "Too many new subscriptions in a minute. Try again in a minute.", { limit: "new subscriptions a minute", max: MOST_PROOFS });
		if (begun === "to-prove") {
			const reason = await unproved(wish);
			if (reason !== undefined) throw refuse(ADDRESS_FAILED, "The address didn't prove that it wants these events.", { reason });
		}
		// As the person stands now: the proof may have taken a while.
		const standing = await standingOf(env, company, { user, app });
		if (standing === undefined || !mayBeTold(standing.role, name)) throw refuse(FORBIDDEN, "Your role in the company isn't told of this.");
		const most = standing.renews ? MOST_MS : connectedUntil - Date.now();
		const ends = await subscribers.keep({ ...wish, renews: standing.renews }, Math.min(Math.max(ttlMs ?? most, LEAST_MS), most));
		if (ends === undefined) throw noRoom();
		// Ledger Desk keeps no news for later, so a place in a list of it means nothing here.
		return { resultType: "complete", id: wish.id, refreshBefore: new Date(ends).toISOString(), cursor: null, truncated: params.cursor != null };
	});

	// Anyone may end their own wish, whatever their role is by now.
	serve("events/unsubscribe", async (params) => {
		const name = momentIn(params);
		const given = Unsubscribe.safeParse(params);
		if (!given.success) throw refuse(ProtocolErrorCode.InvalidParams, "To end a wish, give the event and the address it goes to.");
		await subscribersOf(company).forget(idOf(name, addressIn(given.data.delivery.url)));
		return { resultType: "complete" };
	});
}
