// Every tool of the week's worker, each defined once (spec.md, section 4). Six are marked
// offeredToModel, and a conversation's release names the ones its model is offered: five on
// week-worker.v1 (step 18's), four on week-worker.v2 (the week's process's, without request_approval
// and send_back_week). The week's Durable Object runs the builder's two uploads on the builder's
// behalf. The MCP server lists the same ones in step 21. The one that only reads comes first.
import { addPaper } from "./add-paper";
import { checkWeek } from "./check-week";
import { importWeek } from "./import-week";
import { readPapers } from "./read-papers";
import { recordAnswer } from "./record-answer";
import { recordReview } from "./record-review";
import { requestApproval } from "./request-approval";
import { sendBackWeek } from "./send-back-week";
import { showCaseFile } from "./show-case-file";
import { showWeek } from "./show-week";
import type { ToolDefinition } from "./types";

export { addPaper, checkWeek, importWeek, readPapers, recordAnswer, recordReview, requestApproval, sendBackWeek, showCaseFile, showWeek };

// The list, for listing and looking a tool up by name. Each tool keeps its own input type: code that
// runs one from the list passes it only what the tool's own schema parsed.
export const TOOLS: readonly ToolDefinition<unknown>[] = [showWeek, readPapers, checkWeek, requestApproval, sendBackWeek, importWeek, addPaper];

// Step 19's tools (spec.md, section 11), defined here too. They stay out of TOOLS for now, because my
// test of the tools (test/tools.spec.ts) names the seven of step 18: folding them in, with their rows
// in that test, is mine to do (step 19's NOTES.md). The week's worker offers both lists, each tool to
// the conversations whose release names it.
export const PROCESS_TOOLS: readonly ToolDefinition<unknown>[] = [showCaseFile];

export const ALL_TOOLS: readonly ToolDefinition<unknown>[] = [...TOOLS, ...PROCESS_TOOLS];

// A person's own actions from step 19, which the week's object runs for them: the builder's answers
// and our reviewer's reviews. Never offered to the model, so not in ALL_TOOLS, which Pi registers.
export const PERSON_TOOLS: readonly ToolDefinition<unknown>[] = [recordAnswer, recordReview];
