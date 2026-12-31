// THE RULE FOR BARE PATHS IS GONE (cinatra#5375).
//
// The text told the model to write the address of an account, a contact or a
// startup as a bare path on its own line, because an info card would take its
// place. No extension declares such a card, so the person got a line that opens
// no record.
// The first test looks for the exact strings of that removed rule in every
// markdown page the package ships. The second looks for the exact sentences of
// the rule that stands now in SKILL.md. Neither reads any other wording.

import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SKILLS_DIR = path.join(ROOT, "skills");
const SKILL = path.join(SKILLS_DIR, "chat-assistant-core", "SKILL.md");

// The package ships the folder skills/ (package.json "files"), and npm adds README.md.
const PAGES = [
  path.join(ROOT, "README.md"),
  ...readdirSync(SKILLS_DIR, { recursive: true }).filter((f) => f.endsWith(".md")).map((f) => path.join(SKILLS_DIR, f)),
];

const REMOVED = [
  "Never emit a bare URL except in the first case.",
  "### Case 1 — Embed-renderable resource pages (raw path, own line)",
  "These paths render as a rich embed widget (info card) when the URL is on its own line.",
  "The embed REPLACES the raw URL text in the rendered output.",
  "- Account/company: `/accounts/{accountId}`",
  "- Contact: `/contacts/{contactId}`",
  "- Startup (ROSS Index): `/agents/agent-ross-index/startups/{startupId}`",
  "For these paths, put the URL on its own line as a raw path.",
  "Do NOT use markdown link syntax (it would suppress the embed).",
  "Do NOT repeat the URL as visible text — the embed replaces it.",
  "Rule of thumb: if the path appears in Case 1's list, use a raw path on its own line.",
];

const PRESENT = [
  "When you mention or display any data that has a page in the app — OR send the user to any app route at all — ALWAYS make it clickable: ALWAYS use markdown link syntax `[descriptive label](/path)`.",
  "Never emit a bare URL.",
];

describe("links to app pages (cinatra#5375)", () => {
  it("no shipped markdown page holds an exact string of the removed rule for bare paths", () => {
    const found = PAGES.flatMap((file) => {
      const text = readFileSync(file, "utf8");
      return REMOVED.filter((s) => text.includes(s)).map((s) => `${path.relative(ROOT, file)}: ${s}`);
    });
    assert.deepEqual(found, []);
  });

  it("SKILL.md holds the exact sentences that ask for a markdown link and forbid a bare URL", () => {
    const text = readFileSync(SKILL, "utf8");
    assert.deepEqual(PRESENT.filter((s) => !text.includes(s)), []);
  });
});
