// Anthropic's answer about a plan's usage, the one Claude Code's /usage and Claude's own settings show. It is no
// documented API: whatever it says that this doesn't know is left out, never guessed.

import type { EpochMs } from "@earendil-works/pi-roam/v1";
import type { Limit, Usage, UsageProblem } from "./contract.ts";
import { ask, isObject, SESSION, WEEK } from "./lab.ts";

const ADDRESS = "https://api.anthropic.com/api/oauth/usage";

/** A plan's sign-in, told from an API key by its start. */
export function isPlanToken(key: string | undefined): key is string {
	return key?.startsWith("sk-ant-oat") === true;
}

/** Asks for the usage of the plan `token` is signed in to. */
export async function askUsage(
	token: string,
	now: EpochMs,
	fetcher: typeof fetch = fetch,
): Promise<Usage | UsageProblem> {
	const headers = { authorization: `Bearer ${token}`, "anthropic-beta": "oauth-2025-04-20" };
	return ask(ADDRESS, headers, (body) => readUsage(body, now), fetcher);
}

/** The usage `body` says; `undefined` when it names no limit. */
export function readUsage(body: unknown, now: EpochMs): Usage | undefined {
	if (!isObject(body)) return undefined;
	const limits: Limit[] = [];
	const add = (value: unknown, kind: Pick<Limit, "seconds" | "models">) => {
		if (!isObject(value) || typeof value.utilization !== "number") return;
		const resets = typeof value.resets_at === "string" ? Date.parse(value.resets_at) : Number.NaN;
		limits.push({
			...kind,
			used: Math.min(Math.max(value.utilization, 0), 100),
			...(Number.isNaN(resets) ? {} : { resetsAt: resets as EpochMs }),
		});
	};
	add(body.five_hour, { seconds: SESSION });
	add(body.seven_day, { seconds: WEEK });
	add(body.seven_day_opus, { seconds: WEEK, models: "Opus" });
	add(body.seven_day_sonnet, { seconds: WEEK, models: "Sonnet" });
	// A week of some models alone is also named in a list, whatever the models.
	for (const each of Array.isArray(body.limits) ? body.limits : []) {
		if (!isObject(each) || each.group !== "weekly" || !isObject(each.scope) || !isObject(each.scope.model)) continue;
		const models = each.scope.model.display_name;
		if (typeof models !== "string" || limits.some((limit) => limit.models === models)) continue;
		add({ utilization: each.percent, resets_at: each.resets_at }, { seconds: WEEK, models });
	}
	if (limits.length === 0) return undefined;
	const extra = body.extra_usage;
	if (!isObject(extra) || extra.is_enabled !== true) return { at: now, limits };
	return { at: now, limits, extra: typeof extra.utilization === "number" ? { used: extra.utilization } : {} };
}
