// Every tool of the week's worker, each defined once (spec.md, section 4): the worker offers the
// model the five marked offeredToModel, and the week's Durable Object runs the builder's two uploads
// on the builder's behalf. The MCP server lists the same ones in step 21. The one that only reads
// comes first.
import { addPaper } from "./add-paper";
import { checkWeek } from "./check-week";
import { importWeek } from "./import-week";
import { readPapers } from "./read-papers";
import { requestApproval } from "./request-approval";
import { sendBackWeek } from "./send-back-week";
import { showWeek } from "./show-week";
import type { ToolDefinition } from "./types";

export { addPaper, checkWeek, importWeek, readPapers, requestApproval, sendBackWeek, showWeek };

// The list, for listing and looking a tool up by name. Each tool keeps its own input type: code that
// runs one from the list passes it only what the tool's own schema parsed.
export const TOOLS: readonly ToolDefinition<unknown>[] = [showWeek, readPapers, checkWeek, requestApproval, sendBackWeek, importWeek, addPaper];
