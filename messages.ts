// The plugin's texts people read.

import { usagePlugin } from "./plugin.ts";

export const messages = usagePlugin.messages({
	en: {
		usage: "Usage",
		openUsage: "Show plan usage",
		weekly: "Weekly limit",
		days: (days: string) => `${days}-day limit`,
		hours: (hours: string) => `${hours}-hour limit`,
		ofModels: (limit: string, models: string) => `${limit}, ${models}`,
		daysShort: (days: string) => `${days}d`,
		hoursShort: (hours: string) => `${hours}h`,
		figureName: (provider: string, parts: string) => `${provider} plan usage: ${parts}`,
		used: (share: string) => `${share} used`,
		resets: (left: string, at: string) => `Resets in ${left} (${at})`,
		notStarted: "Starts with your next message",
		reset: "Has just reset",
		extra: "Extra usage",
		extraOn: "On",
		read: (at: string) => `Updated ${at}`,
		refresh: "Refresh",
		reading: "Reading…",
		none: "No Anthropic or OpenAI provider on this Pi. Sign in to one with your plan and its limits show here.",
		noPlan: "Connected with an API key. Limits like these come with a plan's sign-in.",
		signIn: "The sign-in was refused. Sign in again in the provider's settings.",
		busy: "Asked too often. It will be read again in a few minutes.",
		failed: "The usage can't be read right now.",
	},
});
