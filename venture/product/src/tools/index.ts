// Every tool of the week's worker, each defined once (spec.md, section 4). Six are marked
// offeredToModel, and a conversation's release names the ones its model is offered: five on
// week-worker.v1 (step 18's), four on week-worker.v2 (the week's process's, without request_approval
// and send_back_week). The week's Durable Object runs the builder's two uploads on the builder's
// behalf. The MCP server lists none of these, but the people's own, from this same folder
// (CONNECTOR_TOOLS, below). The one that only reads comes first.
import { addPaper } from "./add-paper";
import { askBooks, getReceiptUploadLink, getReviewLink, getWeekStatus, listOpenQuestions, listWeeks, type PersonTool } from "./for-people";
import { saveAnswerDraft, sendAnswers } from "./for-the-screen";
import { checkWeek } from "./check-week";
import { importWeek } from "./import-week";
import { getJobStatus, startWeekCheck } from "./long-work";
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

// What a person may use from their own Claude or ChatGPT (step 21; spec.md, section 14): the connector
// (src/mcp.ts) lists these and the screen's two below, and adds only the week and, for a tool that can't be
// undone, the code of the person's yes. record_answer is the same tool the page's chat uses. The last two are
// step 23's (docs/long-work.md).
export const CONNECTOR_TOOLS: readonly (PersonTool | ToolDefinition<unknown>)[] = [
	listWeeks,
	getWeekStatus,
	listOpenQuestions,
	recordAnswer,
	getReceiptUploadLink,
	askBooks,
	getReviewLink,
	startWeekCheck,
	getJobStatus,
];

// What only the week's screen calls (step 22; docs/screens.md). The connector marks them hidden from the
// model; an AI app that doesn't know screens may still offer them, so each says not to call it. Listed
// apart, so the tool-choice eval never offers them.
export const SCREEN_TOOLS: readonly PersonTool[] = [saveAnswerDraft, sendAnswers];
