// The figures below the message box, beside Pi's own: one per plan signed in to, with its lab's mark and how much of its
// limits is used. A press shows them in detail. Nothing for who may not see them, nor for a provider without a plan.

import { IconButton } from "@earendil-works/elanor-react";
import { Popover, RefreshIcon, useMessages, usePopup } from "@earendil-works/pi-roam/v1/web";
import { ProviderMark } from "@earendil-works/pi-roam/v1/web/providers";
import { useState } from "react";
import type { Limit } from "./contract.ts";
import { Limits, semanticOf, shareWords, windowShort } from "./limits.tsx";
import { messages } from "./messages.ts";
import { atWords } from "./times.ts";
import styles from "./usage-figure.module.css";
import { type PlanUsage, type Signed, useNow, usePlanUsage, useSigned } from "./use-usage.ts";

export function UsageFigures() {
	return useSigned()?.map((signed) => <UsageFigure key={signed.provider} signed={signed} />);
}

function UsageFigure({ signed }: { readonly signed: Signed }) {
	const plan = usePlanUsage(signed.provider);
	return plan.kind === "ready" && plan.usage !== null ? <Figure plan={plan} signed={signed} /> : null;
}

function Figure({
	plan,
	signed,
}: {
	readonly plan: Extract<PlanUsage, { readonly kind: "ready" }>;
	readonly signed: Signed;
}) {
	const { t, locale } = useMessages(messages);
	const now = useNow();
	const popup = usePopup();
	const { usage, problem, refresh } = plan;
	const { kind, name } = signed;
	const words = (usage?.limits ?? [])
		.filter(({ models }) => models === undefined)
		.map((limit) => {
			const share = shareNow(limit, now);
			return {
				seconds: limit.seconds,
				share,
				words: `${t(...windowShort(limit.seconds, locale))} ${shareWords(share, locale)}`,
			};
		});
	return (
		<Popover.Root popup={popup}>
			<Popover.Trigger
				aria-label={t("figureName", name, words.map((each) => each.words).join(", "))}
				className={styles.figure}
				data-usage-figure={kind}
				onClick={() => void refresh()}
			>
				<ProviderMark kind={kind} name={name} size="0.875rem" />
				{words.map((each) => (
					<span data-near={semanticOf(each.share)} key={each.seconds}>
						{each.words}
					</span>
				))}
			</Popover.Trigger>
			<Popover.Portal>
				<Popover.Positioner align="end" side="top" sideOffset={4}>
					<Popover.Popup data-usage-detail="">
						<div className={styles.head}>
							<Popover.Title className={styles.title}>
								<ProviderMark kind={kind} name={name} size="1.125rem" />
								{name}
							</Popover.Title>
							<RefreshButton refresh={refresh} />
						</div>
						<Limits problem={problem} usage={usage} />
						{usage === null ? null : (
							<div className={styles.foot}>{t("read", atWords(usage.at, now, locale))}</div>
						)}
					</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	);
}

/** What `limit` stands at: nothing once its reset is past. */
function shareNow({ resetsAt, used }: Limit, now: number): number {
	return resetsAt !== undefined && resetsAt <= now ? 0 : used;
}

export function RefreshButton({ refresh }: { readonly refresh: () => Promise<void> }) {
	const { t } = useMessages(messages);
	const [busy, setBusy] = useState(false);
	return (
		<IconButton
			aria-label={t("refresh")}
			density="compact"
			disabled={busy}
			hierarchy="tertiary"
			onClick={() => {
				setBusy(true);
				void refresh().finally(() => setBusy(false));
			}}
		>
			<RefreshIcon />
		</IconButton>
	);
}
