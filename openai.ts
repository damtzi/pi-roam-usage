// OpenAI's answer about a ChatGPT plan's usage, the one Codex's /status shows. It is no documented API: whatever it says
// that this doesn't know is left out, never guessed.

import type { EpochMs } from "@earendil-works/pi-roam/v1";
import type { Limit, Usage, UsageProblem } from "./contract.ts";
import { ask, isObject } from "./lab.ts";

const ADDRESS = "https://chatgpt.com/backend-api/wham/usage";

/** The ChatGPT account `key` is signed in to; `undefined` for an API key, or anything else that is no plan's sign-in. */
export function accountOf(key: string): string | undefined {
	const [, claims] = key.split(".");
	if (claims === undefined) return undefined;
	try {
		const said: unknown = JSON.parse(Buffer.from(claims, "base64url").toString("utf8"));
		const auth = isObject(said) ? said["https://api.openai.com/auth"] : undefined;
		const account = isObject(auth) ? auth.chatgpt_account_id : undefined;
		return typeof account === "string" && account !== "" ? account : undefined;
	} catch {
		return undefined;
	}
}

export async function askChatGpt(
	token: string,
	account: string,
	now: EpochMs,
	fetcher: typeof fetch = fetch,
): Promise<Usage | UsageProblem> {
	const headers = { authorization: `Bearer ${token}`, "chatgpt-account-id": account };
	return ask(ADDRESS, headers, (body) => readChatGpt(body, now), fetcher);
}

/** The usage `body` says; `undefined` when it names no limit. */
export function readChatGpt(body: unknown, now: EpochMs): Usage | undefined {
	if (!isObject(body)) return undefined;
	const limits: Limit[] = [];
	const add = (limit: unknown, models?: string) => {
		if (!isObject(limit)) return;
		for (const window of [limit.primary_window, limit.secondary_window]) {
			if (!isObject(window)) continue;
			const { used_percent: used, limit_window_seconds: seconds, reset_at: resets } = window;
			if (typeof used !== "number" || typeof seconds !== "number") continue;
			limits.push({
				seconds,
				...(models === undefined ? {} : { models }),
				used: Math.min(Math.max(used, 0), 100),
				...(typeof resets === "number" && resets > 0 ? { resetsAt: (resets * 1000) as EpochMs } : {}),
			});
		}
	};
	add(body.rate_limit);
	for (const each of Array.isArray(body.additional_rate_limits) ? body.additional_rate_limits : [])
		if (isObject(each) && typeof each.limit_name === "string") add(each.rate_limit, each.limit_name);
	return limits.length === 0 ? undefined : { at: now, limits };
}
