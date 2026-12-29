// What asking any lab for a plan's usage has in common.

import type { Usage, UsageProblem } from "./contract.ts";

export const SESSION = 5 * 3600;
export const DAY = 24 * 3600;
export const WEEK = 7 * DAY;

const PATIENCE_MS = 15_000;

/** Asks `address`, and reads its answer with `read` (`undefined`: it says nothing known). */
export async function ask(
	address: string,
	headers: Record<string, string>,
	read: (body: unknown) => Usage | undefined,
	fetcher: typeof fetch,
): Promise<Usage | UsageProblem> {
	const answer = await fetcher(address, {
		headers,
		// The sign-in goes nowhere else.
		redirect: "error",
		signal: AbortSignal.timeout(PATIENCE_MS),
	});
	if (answer.status === 401 || answer.status === 403) return "signIn";
	if (answer.status === 429) return "busy";
	if (!answer.ok) return "failed";
	return read(await answer.json()) ?? "failed";
}

export function isObject(value: unknown): value is Readonly<Record<string, unknown>> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
