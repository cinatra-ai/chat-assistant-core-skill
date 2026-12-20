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

// THE TEXT NAMES NO OPTIONAL AGENT (cinatra#5409).
//
// The same reasoning holds for every package name in the text, not only for
// links: a name in an example or an instruction is a name the model can hand on,
// and the stored text names an extension the instance may not have. The bundle
// names only placeholders (`@cinatra-ai/<slug>`) and the agent-creation toolkit
// that the dispatch rulebook describes, and finds every other agent through
// `agent_list`.

/** The agent-creation toolkit the dispatch rulebook names; it comes with every instance. */
const TOOLKIT = new Set(["planner-agent", "code-reviewer-agent", "security-reviewer-agent", "lint-policy-agent"]);

/** The names of the form `@cinatra-ai/<name>` and `cinatra_<name>` in a text, placeholders left out. */
function namedPackages(text) {
  const names = [];
  for (const m of text.matchAll(/(?:@cinatra-ai\/|\bcinatra_)([a-z0-9][a-z0-9-]*)/g)) names.push(m[1]);
  for (const m of text.matchAll(/@cinatra-ai\/\{([^}]*)\}/g)) {
    for (const part of m[1].split(",")) names.push(part.trim());
  }
  return names;
}

describe("package names in the text (cinatra#5409)", () => {
  it("no shipped page names an agent other than the toolkit", () => {
    const named = [];
    for (const { name, text } of shippedPages()) {
      for (const pkg of namedPackages(text)) {
        if (pkg === "chat-assistant-core-skill" || TOOLKIT.has(pkg)) continue;
        if (/-agent$/.test(pkg) || /-artifact$/.test(pkg) || /-connector$/.test(pkg)) named.push(`${name}: ${pkg}`);
      }
    }
    assert.deepEqual(named, [], "name an agent through the <slug> placeholder, or find it with agent_list");
  });

  it("a CMS edit finds its content-editor agent through agent_list", () => {
    const skill = readFileSync(path.join(SKILL_DIR, "SKILL.md"), "utf8").replace(/\s+/g, " ");
    assert.match(skill, /Dispatch it with the `packageName` that `agent_list` returns; never write a package name from memory\./);
    assert.match(skill, /lists no content-editor agent for that CMS, say that none is installed here/);
  });

  it("the skill watches no agent package", () => {
    const raw = readFileSync(path.join(SKILL_DIR, "SKILL.md"), "utf8");
    const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(raw)?.[1] ?? "";
    assert.doesNotMatch(frontmatter, /^\s*packages:\s*$/m, "no packages: list in cinatra-watches");
  });
});
