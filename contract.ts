// How much of a plan's limits a model provider's sign-in has used: read from the lab by the server, for the Pi's owners
// only. The sign-in's token stays on the server.

import {
	arr,
	EpochMs,
	method,
	nul,
	num,
	obj,
	oneOf,
	opt,
	Server,
	type Static,
	str,
	union,
} from "@earendil-works/pi-roam/v1";
import { ProviderId } from "@earendil-works/pi-roam/v1/providers";
import { usagePlugin } from "./plugin.ts";

/**
 * One limit: over a window of `seconds` (five hours, a week), for every model or for some alone (`models`). `used` is
 * in percent; `resetsAt` is left out while nothing was used yet.
 */
export const Limit = obj({
	seconds: num(),
	models: opt(str()),
	used: num(),
	resetsAt: opt(EpochMs),
});
export type Limit = Static<typeof Limit>;

/** Usage beyond the plan, where it is turned on: its share of the monthly limit in percent, where there is one. */
export const Extra = obj({ used: opt(num()) });

/** What was read: at `at`; `limits` as the lab gives them, the shortest window first. */
export const Usage = obj({ at: EpochMs, limits: arr(Limit), extra: opt(Extra) });
export type Usage = Static<typeof Usage>;

/** Why there is no newer usage: no plan behind the sign-in (an API key), signed out, asked too often, or no answer. */
export const UsageProblem = oneOf("noPlan", "signIn", "busy", "failed");
export type UsageProblem = Static<typeof UsageProblem>;

export const ProviderUsage = usagePlugin.remote("provider-usage", {
	version: 1,
	params: { provider: ProviderId },
	hostAddress: () => Server(),
	admission: obj({}),
	/** The last usage read, kept while a newer reading fails (`problem`). */
	state: { usage: union([Usage, nul()]), problem: union([UsageProblem, nul()]) },
	/** Reads it now, unless it was read a moment ago. */
	methods: { refresh: method(obj({})) },
});
