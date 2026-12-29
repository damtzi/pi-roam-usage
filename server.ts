// The usage on the server: asked for with the provider's own sign-in, which Pi keeps and refreshes. Only while someone
// looks: a page asks, and at most once a minute reaches the lab.

import {
	type Context,
	defineFacet,
	epochNow,
	isChordError,
	PI_WORKSPACE,
	reportError,
} from "@earendil-works/pi-roam/v1";
import { ModelProvider } from "@earendil-works/pi-roam/v1/providers";
import { admitOwner, ServerRuntime, thingAs } from "@earendil-works/pi-roam/v1/server";
import { ProviderUsage, type Usage, type UsageProblem } from "./contract.ts";
import { askLab } from "./labs.ts";

/** The least time between two questions; after "asked too often", longer. */
const PAUSE_MS = 60_000;
const BUSY_PAUSE_MS = 5 * 60_000;

export default defineFacet((host) => {
	host.serve(
		ProviderUsage,
		({ provider }, _principal, _admitted, self) => {
			const runtime = self.registry(ServerRuntime);
			const asProvider = thingAs(self, ModelProvider);
			const usage = self.writable<Usage | null>(null);
			const problem = self.writable<UsageProblem | null>(null);
			let next = 0;
			let asking: Promise<void> | undefined;
			const ask = async (context: Context) => {
				let answer: Usage | UsageProblem;
				try {
					const signedIn = await runtime.value.host.root(async (ctx) => {
						// As the server, for the owner admitted: the token never leaves this function.
						const ref = await asProvider({ workspace: PI_WORKSPACE, thing: provider }, ctx);
						try {
							const key = (await ref.authorize?.({}, ctx))?.auth.apiKey;
							return key === undefined ? undefined : { lab: ref.info.value.providerType, key };
						} finally {
							ref.release();
						}
					}, context);
					answer = signedIn === undefined ? "noPlan" : await askLab(signedIn.lab, signedIn.key, epochNow());
				} catch (error) {
					answer = isChordError(error) ? "signIn" : "failed";
					reportError("usage: reading a plan's usage", error, context);
				}
				next = Date.now() + (answer === "busy" ? BUSY_PAUSE_MS : PAUSE_MS);
				if (typeof answer === "string") problem.set(answer);
				else {
					usage.set(answer);
					problem.set(null);
				}
			};
			return {
				usage: self.derive([usage], ([now]) => now),
				problem: self.derive([problem], ([now]) => now),
				refresh: async (_args, ctx) => {
					if (asking === undefined && Date.now() < next) return null;
					asking ??= ask(ctx).finally(() => {
						asking = undefined;
					});
					await asking;
					return null;
				},
			};
		},
		{ admit: admitOwner },
	);
});
