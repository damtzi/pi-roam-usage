import assert from "node:assert/strict";
import { it } from "node:test";
import type { EpochMs } from "@earendil-works/pi-roam/v1";
import { askUsage, isPlanToken, readUsage } from "../anthropic.ts";
import { untilWords } from "../times.ts";

const NOW = 1_800_000_000_000 as EpochMs;
const BODY = {
	five_hour: { utilization: 42.4, resets_at: "2027-01-15T10:00:00Z" },
	seven_day: { utilization: 130, resets_at: null },
	seven_day_opus: null,
	seven_day_sonnet: { utilization: 3, resets_at: "2027-01-18T10:00:00Z" },
	extra_usage: { is_enabled: true, utilization: 12 },
	something_new: { utilization: 9 },
	limits: [
		{ group: "session", percent: 42, scope: null },
		{ group: "weekly", percent: 7, resets_at: null, scope: { model: { display_name: "Haiku" } } },
		{ group: "weekly", percent: 3, resets_at: null, scope: { model: { display_name: "Sonnet" } } },
	],
};

it("reads the limits it knows and leaves the rest", () => {
	assert.deepEqual(readUsage(BODY, NOW), {
		at: NOW,
		limits: [
			{ seconds: 5 * 3600, used: 42.4, resetsAt: Date.parse("2027-01-15T10:00:00Z") },
			{ seconds: 7 * 86_400, used: 100 },
			{ seconds: 7 * 86_400, models: "Sonnet", used: 3, resetsAt: Date.parse("2027-01-18T10:00:00Z") },
			{ seconds: 7 * 86_400, models: "Haiku", used: 7 },
		],
		extra: { used: 12 },
	});
	for (const body of [null, "x", [], {}, { five_hour: "soon" }]) assert.equal(readUsage(body, NOW), undefined);
});

it("tells what kept it from an answer, and follows no redirect with the token", async () => {
	const answering =
		(status: number, body: unknown): typeof fetch =>
		async (address, init) => {
			assert.equal(new URL(String(address)).host, "api.anthropic.com");
			assert.equal(init?.redirect, "error");
			return Response.json(body, { status });
		};
	assert.equal(await askUsage("t", NOW, answering(401, {})), "signIn");
	assert.equal(await askUsage("t", NOW, answering(429, {})), "busy");
	assert.equal(await askUsage("t", NOW, answering(500, {})), "failed");
	assert.equal(await askUsage("t", NOW, answering(200, {})), "failed");
	assert.equal(typeof (await askUsage("t", NOW, answering(200, BODY))), "object");
});

it("asks for a plan's sign-in only, never with an API key", () => {
	assert.equal(isPlanToken("sk-ant-oat01-x"), true);
	assert.equal(isPlanToken("sk-ant-api03-x"), false);
	assert.equal(isPlanToken(undefined), false);
});

it("says how long is left in two units", () => {
	const at = (minutes: number) => (NOW + minutes * 60_000) as EpochMs;
	assert.equal(untilWords(at(130), NOW, "en"), "2 hr 10 min");
	assert.equal(untilWords(at(3 * 1440 + 125), NOW, "en"), "3 days 2 hr");
	assert.equal(untilWords(at(0), NOW, "en"), "1 min");
});
