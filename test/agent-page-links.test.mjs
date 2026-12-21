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

/**
 * The agent-creation toolkit the dispatch rulebook names, and the author agent the
 * hand-off of a new agent starts (cinatra#6322); each is a required extension and
 * comes with every instance.
 */
const TOOLKIT = new Set(["planner-agent", "code-reviewer-agent", "security-reviewer-agent", "lint-policy-agent", "author-agent"]);

/** This package's own name. */
const OWN = "chat-assistant-core-skill";

/**
 * Placeholders written without angle brackets: the frontmatter description may
 * not carry angle brackets, so it writes `@cinatra-ai/some-slug`; the discovery
 * ladder writes `@scope/name` for the slug taken from a URL.
 */
const PLACEHOLDERS = new Set(["@cinatra-ai/some-slug", "@scope/name"]);

/**
 * Words of this text that end like an extension package but name none: retired
 * bundle slugs, error reasons and ordinary compounds. A package name is never
 * added here.
 */
const NOT_PACKAGES = new Set([
  "per-agent", "meta-agents", "unknown-agent", "semantic-artifact", "chat-create-artifact",
  "sub-skill", "sub-skills", "concern-skill", "extension-has-no-authoring-skill",
]);

/** The kind suffixes of an extension package's unscoped name. */
const KIND = /-(?:agent|artifact|artifacts|connector|skill|workflow)$/;

/**
 * The extension package names a text names, placeholders and the toolkit left
 * out: a scoped name of any vendor (`@<vendor>/<name>`, also with a brace list
 * of names), the legacy `cinatra_<name>` form, and an unscoped name that ends in
 * a kind suffix.
 */
function namedPackages(text) {
  const found = [];
  const keep = (name) => {
    if (name === OWN || TOOLKIT.has(name)) return;
    found.push(name);
  };
  for (const m of text.matchAll(/@([A-Za-z0-9<][^/\s`]*)\/(\{[^}]*\}|[^\s`)\]"',;]*)/g)) {
    const [whole, vendor, rest] = m;
    if (vendor.startsWith("<") || rest === "" || rest.startsWith("<") || PLACEHOLDERS.has(whole)) continue;
    if (rest.startsWith("{")) {
      for (const part of rest.slice(1, -1).split(",")) keep(part.trim());
    } else {
      keep(rest.replace(/[.:]+$/, ""));
    }
  }
  for (const m of text.matchAll(/\bcinatra_([a-z0-9][a-z0-9-]*)/g)) keep(m[1]);
  for (const m of text.matchAll(/(?<![@\w/.-])([a-z0-9]+(?:-[a-z0-9]+)+)(?![\w-])/g)) {
    if (KIND.test(m[1]) && !NOT_PACKAGES.has(m[1])) keep(m[1]);
  }
  return [...new Set(found)];
}

describe("package names in the text (cinatra#5409)", () => {
  it("the reading catches every form of a package name", () => {
    assert.deepEqual(namedPackages("run `@cinatra-ai/web-research-agent` now"), ["web-research-agent"]);
    assert.deepEqual(namedPackages("run @acme/wordpress-agent now"), ["wordpress-agent"]);
    assert.deepEqual(namedPackages("run @acme/thing now"), ["thing"]);
    assert.deepEqual(namedPackages("Invoke the cinatra_media-feed-lister-agent tool"), ["media-feed-lister-agent"]);
    assert.deepEqual(namedPackages("the wordpress-mcp-connector CHANGELOG"), ["wordpress-mcp-connector"]);
    assert.deepEqual(namedPackages("a `marketing-icp-artifact` or email-artifacts"), ["marketing-icp-artifact", "email-artifacts"]);
    assert.deepEqual(namedPackages("one of `@cinatra-ai/{planner-agent, blog-pipeline-agent}`"), ["blog-pipeline-agent"]);
  });

  it("the reading leaves placeholders, the toolkit and plain words alone", () => {
    assert.deepEqual(namedPackages("`@cinatra-ai/<slug>`, `@<vendor>/<slug>`, `cinatra_<slug>`, `@cinatra-ai/`"), []);
    assert.deepEqual(namedPackages("is @cinatra-ai/some-slug installable; extract the `@scope/name` slug"), []);
    assert.deepEqual(namedPackages("`@cinatra-ai/planner-agent` and lint-policy-agent"), []);
    assert.deepEqual(namedPackages("a per-agent tool, @claude-code, me@example.com, an unknown-agent error"), []);
  });

  it("no shipped page names an extension package other than the toolkit", () => {
    const named = [];
    for (const { name, text } of shippedPages()) {
      for (const pkg of namedPackages(text)) named.push(`${name}: ${pkg}`);
    }
    assert.deepEqual(named, [], "name an agent through the <slug> placeholder, or find it with agent_list");
  });

  it("a CMS edit finds its content-editor agent through agent_list", () => {
    const skill = readFileSync(path.join(SKILL_DIR, "SKILL.md"), "utf8").replace(/\s+/g, " ");
    assert.match(skill, /Exactly one match: dispatch it with the `packageName` that `agent_list` returns\./);
    assert.match(skill, /No match: say that no content-editor agent for that CMS is installed here/);
    assert.match(skill, /Two or more matches: list them \(`name` and `packageName`\) and ask the person which one to use\. Call no `agent_run`, and send no instanceId, postId, nodeId or edit instructions to any of them, until the person has chosen one\./);
    assert.match(skill, /Never write a package name from memory\./);
  });

  it("one rule for finding the package of a run request", () => {
    const skill = readFileSync(path.join(SKILL_DIR, "SKILL.md"), "utf8").replace(/\s+/g, " ");
    assert.match(skill, /when the package name is present in the prompt, pass it as `packageName` directly and do not call `agent_list` first\. When the person names an agent without its package name/);
    assert.match(skill, /call `agent_list` first to resolve it, then `agent_run` the `packageName` it returns/);
  });

  it("the skill watches no agent package", () => {
    const raw = readFileSync(path.join(SKILL_DIR, "SKILL.md"), "utf8");
    const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(raw)?.[1] ?? "";
    assert.doesNotMatch(frontmatter, /^\s*packages:\s*$/m, "no packages: list in cinatra-watches");
  });
});
