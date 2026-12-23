// send_back_week (spec.md, sections 4 and 5): the checked week goes back to the builder, through the
// door. The door decides: it lets the week go only once our reviewer has approved this very week, as
// it is now, and says otherwise what the week waits for. The key is kept with api.memo() before the
// door call, so a rerun after a crash never sends the week twice.
import { z } from "zod";
import { command, notCommitted } from "./door-calls";
import { defineLedgerTool } from "./types";

export const sendBackWeek = defineLedgerTool({
	name: "send_back_week",
	description:
		"Sends the checked week back to the builder. It goes only once our reviewer has approved this very week; otherwise it says what the week still waits for, and nothing is sent.",
	input: z.strictObject({}),
	annotations: { readOnlyHint: false, destructiveHint: false },
	role: "worker",
	offeredToModel: true,
	async run(_input, context) {
		const key = await context.keep("send_back_week", () => `send-back-${crypto.randomUUID()}`);
		const answer = await command(context, { operation: "send_back_week", key, input: { week: context.week } });
		if (answer.outcome === "COMMITTED") return { text: `The week ${context.week} was sent back to the builder.` };
		return notCommitted(answer, "Sending the week back");
	},
});
