// When a limit resets, in the reader's words: how long until then, and the time of day (with the day, if not today).

import type { EpochMs } from "@earendil-works/pi-roam/v1";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** How long from `now` until `at`, its two largest units ("2 hr 10 min", "3 days 4 hr"); under a minute, a minute. */
export function untilWords(at: EpochMs, now: number, locale: string | undefined): string {
	const left = Math.max(Math.ceil((at - now) / MINUTE) * MINUTE, MINUTE);
	const parts: readonly (readonly [number, "day" | "hour" | "minute"])[] =
		left >= DAY
			? [
					[Math.floor(left / DAY), "day"],
					[Math.floor((left % DAY) / HOUR), "hour"],
				]
			: [
					[Math.floor(left / HOUR), "hour"],
					[Math.floor((left % HOUR) / MINUTE), "minute"],
				];
	return parts
		.filter(([amount]) => amount > 0)
		.map(([amount, unit]) =>
			new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: "short" }).format(amount),
		)
		.join(" ");
}

/** The moment `at`: its time today, else with its weekday. */
export function atWords(at: EpochMs, now: number, locale: string | undefined): string {
	const today = new Date(at).toDateString() === new Date(now).toDateString();
	return new Intl.DateTimeFormat(locale, {
		...(today ? {} : { weekday: "short" }),
		hour: "numeric",
		minute: "2-digit",
	}).format(at);
}
