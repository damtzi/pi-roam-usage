// The plans signed in to on this Pi and how much of each is used, for the page.

import { BACKGROUND_CONTEXT, idOf, type KindName, PI_WORKSPACE } from "@earendil-works/pi-roam/v1";
import { builtInModelProvider, ModelProvider, type ProviderId } from "@earendil-works/pi-roam/v1/providers";
import { useHeld, useThings, useWorkspace } from "@earendil-works/pi-roam/v1/web";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ProviderUsage, type Usage, type UsageProblem } from "./contract.ts";

const INFO = ["info"] as const;
const READ = ["usage", "problem"] as const;
const EVERY_MS = 2 * 60_000;

/** The providers whose plans say how much of them is used (`labs.ts`). */
const Anthropic = builtInModelProvider("anthropic");
const OpenAI = builtInModelProvider("openai");
const Codex = builtInModelProvider("openai-codex");

/** A provider signed in here, as its mark and its name need it. */
export type Signed = { readonly provider: ProviderId; readonly kind: KindName; readonly name: string };

const NONE: readonly Signed[] = [];

/** This Pi's providers of such labs, in a fixed order; `undefined` while they are read. */
export function useSigned(): readonly Signed[] | undefined {
	const pi = useWorkspace(PI_WORKSPACE, INFO);
	const info = pi.kind === "ready" ? pi.held.data.info : undefined;
	const workspace = info?.present === true ? info.workspace : PI_WORKSPACE;
	const lists = [
		useThings(workspace, { kind: Anthropic }),
		useThings(workspace, { kind: OpenAI }),
		useThings(workspace, { kind: Codex }),
	];
	if (lists.some(({ kind }) => kind === "loading")) return undefined;
	const signed = lists.flatMap((list) =>
		list.kind === "ready"
			? list.rows.flatMap((row) => {
					const provider = idOf(ModelProvider, row);
					return provider === undefined ? [] : [{ provider, kind: row.kind, name: row.name }];
				})
			: [],
	);
	return signed.length === 0 ? NONE : signed;
}

export type PlanUsage =
	/** Not known yet, or not this person's to see. */
	| { readonly kind: "loading" }
	| { readonly kind: "unavailable" }
	| {
			readonly kind: "ready";
			readonly usage: Usage | null;
			readonly problem: UsageProblem | null;
			readonly refresh: () => Promise<void>;
	  };

/** What is used of `provider`'s plan: held by the owner, read again while someone can see it. */
export function usePlanUsage(provider: ProviderId): PlanUsage {
	const params = useMemo(() => ({ provider }), [provider]);
	const hold = useHeld(ProviderUsage, params, READ);
	const plain = hold.kind === "ready" ? hold.held.plain : undefined;
	const refresh = useCallback(async () => {
		// A failure is the object's to say (`problem`); a lost connection comes back by itself.
		await plain?.refresh({}, BACKGROUND_CONTEXT).catch(() => undefined);
	}, [plain]);
	useEffect(() => {
		const look = () => {
			if (document.visibilityState === "visible") void refresh();
		};
		look();
		const timer = setInterval(look, EVERY_MS);
		document.addEventListener("visibilitychange", look);
		return () => {
			clearInterval(timer);
			document.removeEventListener("visibilitychange", look);
		};
	}, [refresh]);
	if (hold.kind === "ready") return { kind: "ready", ...hold.held.data, refresh };
	return { kind: hold.kind === "loading" ? "loading" : "unavailable" };
}

/** The time now, told again each half minute: for how long is left. */
export function useNow(): number {
	const [now, setNow] = useState(() => Date.now());
	useEffect(() => {
		const timer = setInterval(() => setNow(Date.now()), 30_000);
		return () => clearInterval(timer);
	}, []);
	return now;
}
