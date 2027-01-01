// import_week (spec.md, sections 2 and 4): the builder's bank export for the week, read strictly
// (src/week/import.ts) and imported through the door. One row it can't read refuses the whole file,
// naming the row. The week is the week's own Durable Object's, and the currency the company's, never
// the file's or the caller's say. Not offered to the model: the builder's upload comes in on the
// builder's behalf, outside the model's run. When a file doesn't show whether the day or the month
// comes first in its dates, the builder's page asks, and their answer comes in the tool's context.
import { z } from "zod";
import { type BankLine, importBankCsv } from "../week/import";
import { command } from "./door-calls";
import { defineLedgerTool } from "./types";
import { uploadNotDone, uploadRefused } from "./uploads";

// A week's bank export is a few kilobytes; this is far above any real one.
const MAX_CSV_CHARACTERS = 1_000_000;

const paymentOf = (line: BankLine | undefined) => (line === undefined ? {} : { date: line.date, words: line.words, direction: line.direction, amount: line.amount, currency: line.currency });

export const importWeek = defineLedgerTool({
	name: "import_week",
	description:
		"Imports one week's bank export, the text of a CSV file, for the builder. Every line must be dated in the week, with exactly one of a debit or a credit, and the balances must add up. One row that can't be read refuses the whole file, naming the row.",
	input: z.strictObject({ csv: z.string().min(1).max(MAX_CSV_CHARACTERS), fileName: z.string().min(1).max(255) }),
	annotations: { readOnlyHint: false, destructiveHint: false },
	role: "builder",
	offeredToModel: false,
	async run({ csv, fileName }, context) {
		const currency = await context.records.currency();
		if (currency === undefined) return uploadRefused("This company has no settings, so no bank export can be imported.");
		const imported = importBankCsv(csv, { fileName, week: context.week, currency, ...(context.dateOrder === undefined ? {} : { dateOrder: context.dateOrder }) });
		if (!imported.ok) {
			return uploadRefused(`The bank export was refused, and nothing was recorded. ${imported.problems.map((problem) => problem.text).join(" ")}`, imported.asks);
		}
		const bank = imported.export;
		const key = await context.keep("import_week", () => `import-${crypto.randomUUID()}`);
		const balances = { ...(bank.opening === undefined ? {} : { opening: bank.opening }), ...(bank.closing === undefined ? {} : { closing: bank.closing }) };
		const input = {
			week: bank.week,
			fileName: bank.fileName,
			lines: bank.lines,
			control: bank.control,
			fingerprint: bank.fingerprint,
			...balances,
		};
		const answer = await command(context, { operation: "import_week", key, input });
		if (answer.outcome !== "COMMITTED") return uploadNotDone(answer, "Importing the bank export");
		const data = {
			status: "imported",
			week: bank.week,
			lines: bank.control.count,
			moneyOut: bank.control.moneyOut,
			moneyIn: bank.control.moneyIn,
			currency: bank.control.currency,
			// Named, because no balance is one of the lines: a client may write "Closing balance" on a payment too.
			...balances,
			// Each with the payment it is about: a line's number alone tells the builder nothing.
			notices: bank.notices.map((notice) => ({ ...notice, ...paymentOf(bank.lines.find(({ id }) => id === notice.line)) })),
		};
		return { text: JSON.stringify(data), data };
	},
});
