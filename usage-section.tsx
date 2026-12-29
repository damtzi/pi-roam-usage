// Usage in the person's own settings: every plan's limits, and why there are none where there are none.

import { Heading, Text } from "@earendil-works/elanor-react";
import { NotAvailable, useMessages } from "@earendil-works/pi-roam/v1/web";
import { ProviderMark } from "@earendil-works/pi-roam/v1/web/providers";
import { Limits } from "./limits.tsx";
import { messages } from "./messages.ts";
import { atWords } from "./times.ts";
import { RefreshButton } from "./usage-figure.tsx";
import styles from "./usage-section.module.css";
import { type Signed, useNow, usePlanUsage, useSigned } from "./use-usage.ts";

export function UsageSection() {
	const { t } = useMessages(messages);
	const signed = useSigned();
	return (
		<div className={styles.section} data-usage-section="">
			{signed === undefined ? <Text>{t("reading")}</Text> : null}
			{signed?.length === 0 ? <Text>{t("none")}</Text> : null}
			{signed?.map((each) => (
				<Plan key={each.provider} signed={each} />
			))}
		</div>
	);
}

function Plan({ signed }: { readonly signed: Signed }) {
	const { t, locale } = useMessages(messages);
	const { provider, kind, name } = signed;
	const plan = usePlanUsage(provider);
	const now = useNow();
	return (
		<section aria-label={name} className={styles.plan}>
			<div className={styles.head}>
				<Heading className={styles.title} level={3} size={5}>
					<ProviderMark kind={kind} name={name} size="1.25rem" />
					{name}
				</Heading>
				{plan.kind === "ready" ? (
					<>
						<span className={styles.read}>
							{plan.usage === null ? "" : t("read", atWords(plan.usage.at, now, locale))}
						</span>
						<RefreshButton refresh={plan.refresh} />
					</>
				) : null}
			</div>
			{plan.kind === "ready" ? <Limits problem={plan.problem} usage={plan.usage} /> : null}
			{plan.kind === "loading" ? <Text>{t("reading")}</Text> : null}
			{plan.kind === "unavailable" ? <NotAvailable /> : null}
		</section>
	);
}
