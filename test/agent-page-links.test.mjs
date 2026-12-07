// AN AGENT PAGE LINK NAMES NO AGENT (cinatra#5409).
//
// This bundle is a required extension: every Cinatra instance stores its text,
// also an instance on which no optional agent is installed. A link example that
// names one agent's page (`/agents/<vendor>/<slug>/...` with a real slug) sends
// the model, and through it the user, to a page that is absent wherever that
// agent is not installed. The bundle shows the link form with placeholders and
// tells the model to take the vendor and slug from what `agent_list` returns.
// These cases read every page the package ships and stay red if a link to one
// named agent's page comes back.

import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SKILL_DIR = path.join(ROOT, "skills", "chat-assistant-core");
const REFERENCES_DIR = path.join(SKILL_DIR, "references");

/** Every markdown page this package ships, as { name, text } (README.md: npm publishes it). */
function shippedPages() {
  const pages = [
    { name: "README.md", text: readFileSync(path.join(ROOT, "README.md"), "utf8") },
    { name: "SKILL.md", text: readFileSync(path.join(SKILL_DIR, "SKILL.md"), "utf8") },
  ];
  for (const entry of readdirSync(REFERENCES_DIR).sort()) {
    if (entry.endsWith(".md")) {
      pages.push({ name: `references/${entry}`, text: readFileSync(path.join(REFERENCES_DIR, entry), "utf8") });
    }
  }
  return pages;
}

/** The targets of the markdown links to an agent's page: `](/agents/<vendor>/<slug>...)`. */
function agentPageLinkTargets(text) {
  return [...text.matchAll(/\]\((\/agents\/[^/)\s]+\/[^)\s]+)\)/g)].map((m) => m[1]);
}

describe("agent page links (cinatra#5409)", () => {
  it("no shipped page links to the page of one named agent", () => {
    const named = [];
    for (const { name, text } of shippedPages()) {
      for (const target of agentPageLinkTargets(text)) {
        const [vendor, slug] = target.split("/").slice(2, 4);
        if (!/^<[^>]+>$/.test(vendor) || !/^<[^>]+>$/.test(slug)) named.push(`${name}: ${target}`);
      }
    }
    assert.deepEqual(named, [], "an agent page link must use the <vendor>/<slug> placeholders");
  });

  it("the link form is still shown, with the agent_list road to fill it", () => {
    const skill = readFileSync(path.join(SKILL_DIR, "SKILL.md"), "utf8").replace(/\s+/g, " ");
    assert.ok(skill.includes("](/agents/<vendor>/<slug>/new)"), "the placeholder link form is shown");
    assert.match(skill, /`@<vendor>\/<slug>` as `agent_list` returns it/, "the slug comes from agent_list");
  });
});
