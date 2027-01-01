// The model's part of a week's check where the recorded models run and no test gives their answers: online,
// on staging, and on my Mac with npm run dev:pages and dev:email. Without it, every week's check there
// would fail, and a week that failed can't be started again.
//
// It makes the one decision the check needs, "check the week", then says it is done. It reads no paper
// and gives no value: the questions come from check_week's own code, as they always do (spec.md,
// section 4). Used only where RECORDED_CHECK is "yes" (cloudflare.config.ts), for made-up data.
import { fauxAssistantMessage, type FauxProviderHandle, type FauxResponseFactory, fauxToolCall } from "@earendil-works/pi-ai/providers/faux";

export function giveFixedCheck(model: Pick<FauxProviderHandle, "setResponses" | "appendResponses">): void {
	// Each answer comes from the conversation itself, never from its place in a list, so a check that is
	// run again after a restart goes on where it was.
	const next: FauxResponseFactory = (context) => {
		model.appendResponses([next]);
		return context.messages.at(-1)?.role === "toolResult"
			? fauxAssistantMessage("Checked. No model read the papers here; the questions come from the week's own check.")
			: fauxAssistantMessage([fauxToolCall("check_week", {})], { stopReason: "toolUse" });
	};
	model.setResponses([next]);
}
