// The labs whose plans say how much of them is used, by Pi's own name for the provider.

import type { EpochMs } from "@earendil-works/pi-roam/v1";
import { askUsage, isPlanToken } from "./anthropic.ts";
import type { Usage, UsageProblem } from "./contract.ts";
import { accountOf, askChatGpt } from "./openai.ts";

/** Asks `lab` with its sign-in `key`; "noPlan" for an API key and for a lab not known here. */
export async function askLab(lab: string, key: string, now: EpochMs): Promise<Usage | UsageProblem> {
	if (lab === "anthropic") return isPlanToken(key) ? askUsage(key, now) : "noPlan";
	if (lab === "openai" || lab === "openai-codex") {
		const account = accountOf(key);
		return account === undefined ? "noPlan" : askChatGpt(key, account, now);
	}
	return "noPlan";
}
