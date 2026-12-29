// The limits in detail: a bar each, how much is used and when it resets. In the popover and in the settings alike.

import { Meter, Text } from "@earendil-works/elanor-react";
import { useMessages } from "@earendil-works/pi-roam/v1/web";
import type { Limit, Usage, UsageProblem } from "./contract.ts";
import { DAY, WEEK } from "./lab.ts";
import styles from "./limits.module.css";
import { messages } from "./messages.ts";
import { atWords, untilWords } from "./times.ts";
import { useNow } from "./use-usage.ts";

/** How near a limit's end is: quiet, a warning from 75%, negative from 90%, as Claude has it. */
export function semanticOf(used: number): "neutral" | "warning" | "negative" {
	return used < 75 ? "neutral" : used < 90 ? "warning" : "negative";
}

/** A limit's window as a message: the week, else its days or its hours. */
function windowWords(
	seconds: number,
	locale: string | undefined,
): readonly ["weekly", undefined] | readonly ["days" | "hours", string] {
	if (seconds === WEEK) return ["weekly", undefined];
	return seconds >= DAY
		? ["days", Math.round(seconds / DAY).toLocaleString(locale)]
		: ["hours", Math.max(Math.round(seconds / 3600), 1).toLocaleString(locale)];
}

/** The same in a letter: "5h", "7d". */
export function windowShort(
	seconds: number,
	locale: string | undefined,
): readonly ["daysShort" | "hoursShort", string] {
	return seconds >= DAY
		? ["daysShort", Math.round(seconds / DAY).toLocaleString(locale)]
		: ["hoursShort", Math.max(Math.round(seconds / 3600), 1).toLocaleString(locale)];
}

/** A share in percent, as the reader writes it. */
export function shareWords(used: number, locale: string | undefined): string {
	return new Intl.NumberFormat(locale, { style: "percent" }).format(Math.round(used) / 100);
}

export function Limits({ usage, problem }: { readonly usage: Usage | null; readonly problem: UsageProblem | null }) {
	const { t, locale } = useMessages(messages);
	const now = useNow();
	return (
		<div className={styles.limits} data-usage-limits="">
			{usage?.limits.map((limit) => (
				<LimitRow key={`${limit.seconds} ${limit.models ?? ""}`} limit={limit} now={now} />
			))}
			{usage?.extra === undefined ? null : (
				<div className={styles.head}>
					<span>{t("extra")}</span>
					<span className={styles.quiet}>
						{usage.extra.used === undefined ? t("extraOn") : t("used", shareWords(usage.extra.used, locale))}
					</span>
				</div>
			)}
			{problem === null ? null : <Text className={styles.quiet}>{t(problem)}</Text>}
			{usage === null && problem === null ? <Text className={styles.quiet}>{t("reading")}</Text> : null}
		</div>
	);
}

function LimitRow({ limit, now }: { readonly limit: Limit; readonly now: number }) {
	const { t, locale } = useMessages(messages);
	const { models, resetsAt, used } = limit;
	const [key, count] = windowWords(limit.seconds, locale);
	const window = key === "weekly" ? t(key) : t(key, count);
	const name = models === undefined ? window : t("ofModels", window, models);
	// Past its reset, what was read says nothing any more.
	const over = resetsAt !== undefined && resetsAt <= now;
	const share = over ? 0 : used;
	const semantic = semanticOf(share);
	return (
		<div className={styles.limit}>
			<div className={styles.head}>
				<span>{name}</span>
				<span>{t("used", shareWords(share, locale))}</span>
			</div>
			<Meter.Root aria-label={name} className={styles.meter} semantic={semantic} value={share}>
				<Meter.Track className={styles.track}>
					<Meter.Indicator className={semantic === "neutral" ? styles.neutral : undefined} />
				</Meter.Track>
			</Meter.Root>
			<span className={styles.quiet}>
				{resetsAt === undefined
					? t("notStarted")
					: over
						? t("reset")
						: t("resets", untilWords(resetsAt, now, locale), atWords(resetsAt, now, locale))}
			</span>
		</div>
	);
}
