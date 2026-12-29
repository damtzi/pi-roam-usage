// The page side: the figures below the message box, Usage in the person's settings, and the command opening it.

import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { type Command, command, MonitoringIcon, pageHold, useCommand } from "@earendil-works/pi-roam/v1/web";
import { MeModalRoute } from "@earendil-works/pi-roam/v1/web/chrome";
import { openModalRoute } from "@earendil-works/pi-roam/v1/web/kit";
import { preferenceSection } from "@earendil-works/pi-roam/v1/web/preferences";
import { composerPart } from "@earendil-works/pi-roam/v1/web/transcript";
import { messages } from "./messages.ts";
import { usagePlugin } from "./plugin.ts";
import { UsageFigures } from "./usage-figure.tsx";
import { UsageSection } from "./usage-section.tsx";

const SECTION = "usage";

const OpenUsage: Command = {
	id: usagePlugin.id("open"),
	title: messages.message("openUsage"),
	icon: MonitoringIcon,
	keys: ["mod+g u", "g u"],
};

export default defineFacet((_host, self) => {
	self.contribute(Translations, messages.translations);
	composerPart(self, { slot: "footer", part: usagePlugin.id("figure"), component: UsageFigures });
	preferenceSection(self, {
		name: SECTION,
		title: messages.message("usage"),
		icon: MonitoringIcon,
		component: UsageSection,
	});
	command(self, OpenUsage);
	pageHold(self, OpenUsageHold);
});

function OpenUsageHold() {
	useCommand(OpenUsage, () => openModalRoute(MeModalRoute, [SECTION]));
	return null;
}
