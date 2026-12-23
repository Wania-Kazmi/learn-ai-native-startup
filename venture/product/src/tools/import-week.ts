// import_week (spec.md, sections 2 and 4): the builder's bank export for the week, read strictly
// (src/week/import.ts) and imported through the door. One row it can't read refuses the whole file,
// naming the row. The week is the week's own Durable Object's, and the currency the company's, never
// the file's or the caller's say. Not offered to the model: the builder's upload comes in on the
// builder's behalf, outside the model's run.
import { z } from "zod";
import { importBankCsv } from "../week/import";
import { command } from "./door-calls";
import { defineLedgerTool } from "./types";
import { uploadNotDone, uploadRefused } from "./uploads";

// A week's bank export is a few kilobytes; this is far above any real one.
const MAX_CSV_CHARACTERS = 1_000_000;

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
		const imported = importBankCsv(csv, { fileName, week: context.week, currency });
		if (!imported.ok) {
			return uploadRefused(`The bank export was refused, and nothing was recorded. ${imported.problems.map((problem) => problem.text).join(" ")}`);
		}
		const bank = imported.export;
		const key = await context.keep("import_week", () => `import-${crypto.randomUUID()}`);
		const input = {
			week: bank.week,
			fileName: bank.fileName,
			lines: bank.lines,
			control: bank.control,
			fingerprint: bank.fingerprint,
			...(bank.opening === undefined ? {} : { opening: bank.opening }),
			...(bank.closing === undefined ? {} : { closing: bank.closing }),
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
			notices: bank.notices,
		};
		return { text: JSON.stringify(data), data };
	},
});
