// The worker's one tool: look up a business's chart of accounts (the list of
// categories its books use). Everything here is made up: there is no real business.
// The categories are Claude's practice draft. No accountant has checked them.
import type Anthropic from "@anthropic-ai/sdk";

// What the model sees: the tool's name, what it does, and input_schema, the exact
// shape its input must have (written in JSON Schema). strict: true makes the API
// hold a finished tool request to that shape. An answer cut off at max_tokens can
// still hold a broken one (see fixtures/handmade-cut-off.json), so the loop checks
// the stop reason and the input before it runs the tool.
// BetaTool is the SDK's beta tool type (loop.ts says why this worker uses the beta versions).
export const lookupCategoriesTool: Anthropic.Beta.Messages.BetaTool = {
  name: "lookupCategories",
  description:
    "Look up the chart of accounts (the categories its books use) for one business. " +
    "Returns each category's code, name and what belongs in it.",
  strict: true,
  input_schema: {
    type: "object",
    properties: {
      businessId: { type: "string", description: "The business's ID, as given in the task" },
    },
    required: ["businessId"],
    additionalProperties: false, // no fields other than businessId
  },
};

export type Category = { code: string; name: string; use: string };

// One made-up small house builder, with three houses being built.
export const CHARTS: Record<string, Category[]> = {
  "demo-builder": [
    { code: "5010", name: "Materials: cement and steel", use: "Cement, steel bars and binding wire bought for a house" },
    { code: "5020", name: "Materials: bricks, sand and gravel", use: "Bricks, blocks, sand, gravel and crush" },
    { code: "5030", name: "Labour contractor payments", use: "Weekly payments to labour contractors for their crews" },
    { code: "5040", name: "Subcontractors", use: "Electricians, plumbers, tile fixers and other specialists" },
    { code: "5050", name: "Equipment hire", use: "Mixers, scaffolding and shuttering hired by the day or month" },
    { code: "5060", name: "Permits and fees", use: "Approval, map, inspection and connection fees" },
    { code: "6010", name: "Site petty cash", use: "Small daily site buys, such as nails, fuel and transport" },
    { code: "6020", name: "Office and admin", use: "Office rent, phone and stationery" },
    { code: "1210", name: "Advances to contractors", use: "Money paid to a contractor before their work is done" },
    { code: "2010", name: "Client advances", use: "Money a client paid before the work it pays for is done" },
  ],
};

// Runs when the model asks for the tool. It returns text, because a tool's
// result goes back to the model as text.
export function lookupCategories(input: { businessId: string }): string {
  const chart = CHARTS[input.businessId];
  if (!chart) return JSON.stringify({ error: `No business with ID "${input.businessId}"` });
  return JSON.stringify(chart);
}
