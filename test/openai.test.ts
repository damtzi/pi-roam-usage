import assert from "node:assert/strict";
import { it } from "node:test";
import type { EpochMs } from "@earendil-works/pi-roam/v1";
import { askLab } from "../labs.ts";
import { accountOf, askChatGpt, readChatGpt } from "../openai.ts";

const NOW = 1_800_000_000_000 as EpochMs;
const signIn = (claims: object) => `h.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.s`;
const PLAN = signIn({ "https://api.openai.com/auth": { chatgpt_account_id: "acc" } });
const window = (used_percent: number, limit_window_seconds: number) => ({
	used_percent,
	limit_window_seconds,
	reset_at: 1_800_003_600,
});

it("tells a ChatGPT sign-in from an API key", () => {
	assert.equal(accountOf(PLAN), "acc");
	for (const key of ["sk-proj-abc", "a.b.c", signIn({}), ""]) assert.equal(accountOf(key), undefined);
});

it("reads both windows, and those of some models alone", () => {
	const usage = readChatGpt(
		{
			rate_limit: { primary_window: window(12, 18_000), secondary_window: window(101, 604_800) },
			additional_rate_limits: [{ limit_name: "Spark", rate_limit: { primary_window: window(3, 18_000) } }],
		},
		NOW,
	);
	const resetsAt = 1_800_003_600_000;
	assert.deepEqual(usage?.limits, [
		{ seconds: 18_000, used: 12, resetsAt },
		{ seconds: 604_800, used: 100, resetsAt },
		{ seconds: 18_000, models: "Spark", used: 3, resetsAt },
	]);
	for (const body of [null, {}, { rate_limit: null }]) assert.equal(readChatGpt(body, NOW), undefined);
});

it("sends the sign-in to ChatGPT alone, for its own account", async () => {
	const fetcher: typeof fetch = async (address, init) => {
		assert.equal(new URL(String(address)).host, "chatgpt.com");
		assert.equal(new Headers(init?.headers).get("chatgpt-account-id"), "acc");
		assert.equal(init?.redirect, "error");
		return Response.json({ rate_limit: { primary_window: window(1, 18_000) } });
	};
	assert.equal(typeof (await askChatGpt(PLAN, "acc", NOW, fetcher)), "object");
});

it("asks nobody with an API key or for another lab", async () => {
	assert.equal(await askLab("openai", "sk-proj-x", NOW), "noPlan");
	assert.equal(await askLab("anthropic", "sk-ant-api03-x", NOW), "noPlan");
	assert.equal(await askLab("mistral", PLAN, NOW), "noPlan");
});
