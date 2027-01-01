// THE CHAT WINDOW ON A WEBSITE (cinatra#7557).
//
// This bundle also reaches the chat window that a connected website shows. That
// window has a closed tool list: it starts an agent with `agent_named_start` and
// has neither `agent_run` nor `agent_list`. The page that is open on the website
// comes with the turn as "Open page", and the agent that edits it as "Agent data".
// These cases pin that the bundle tells the model so, in the core text and at both
// places that order `agent_run` as the first action.
//
// Every assertion reads WHITESPACE-NORMALIZED text, so a line rewrap is not a
// failure; only the words are pinned.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SKILL_DIR = path.join(ROOT, "skills", "chat-assistant-core");
const raw = readFileSync(path.join(SKILL_DIR, "SKILL.md"), "utf8");
const dispatch = readFileSync(path.join(SKILL_DIR, "references", "chat-agent-dispatch.md"), "utf8");

const flat = (s) => s.replace(/\s+/g, " ");

/** The text between a heading line and the next heading of the same or a higher level. */
function section(text, heading) {
  const lines = text.split(/\r?\n/);
  const start = lines.indexOf(heading);
  if (start === -1) return "";
  const level = /^#+/.exec(heading)[0].length;
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((l) => (/^#+(?= )/.exec(l)?.[0].length ?? 99) <= level);
  return flat((end === -1 ? rest : rest.slice(0, end)).join("\n"));
}

/** The entries of one list (`primitives` or `paths`) under `cinatra-watches` in the frontmatter. */
function watched(key) {
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(raw)?.[1] ?? "";
  const all = frontmatter.split(/\r?\n/);
  const head = all.indexOf("  cinatra-watches:");
  assert.notEqual(head, -1, "the skill has cinatra-watches");
  // The mapping ends at the first line that is not indented under its key.
  const end = all.findIndex((line, i) => i > head && !line.startsWith("    "));
  const lines = all.slice(head + 1, end === -1 ? all.length : end);
  const start = lines.indexOf(`    ${key}:`);
  assert.notEqual(start, -1, `cinatra-watches has the list ${key}`);
  const items = [];
  for (const line of lines.slice(start + 1)) {
    const item = /^ {6}- (\S+)$/.exec(line);
    if (!item) break;
    items.push(item[1]);
  }
  return items;
}

const website = section(raw, "### In the chat window on a website");

describe("the chat window on a website (cinatra#7557)", () => {
  it("overrides every rule that names the tools this window does not have", () => {
    assert.match(website, /When your tools are like that, this part overrides every rule that names `agent_run` or `agent_list`, here and in the references\./);
  });

  it("starts an agent with the start this window has and adds nothing to its answer", () => {
    assert.match(website, /has `agent_named_start` and has neither `agent_run` nor `agent_list`/);
    assert.match(website, /`agent_named_start` with `packageName` and `inputParams` \(a stringified JSON object\)/);
    assert.match(
      website,
      /Say its `message` back exactly as it is written, a refusal too, and add nothing to it but the name of a page you had to look up\./,
    );
  });

  it("starts the editing agent with the values of the turn and writes no content itself", () => {
    assert.match(website, /To edit the content of a page, start the editing agent; never write the changed content yourself\./);
    assert.match(website, /take `packageName` and the input names from "Agent data", and `instanceId` from "Open page"\./);
    assert.match(website, /`inputParams` also carries the change the person asks for\./);
  });

  it("uses the open page when the person names no other page", () => {
    assert.match(
      website,
      /For a page edit, when the person says "this page" or names no page, the open page is meant: fill in `instanceId` and the page's id \(`resourceId`\) from "Open page", under the input names that "Agent data" gives\./,
    );
    assert.match(website, /You have these values, so do not ask for them\./);
  });

  it("looks another named page up itself, and only with a tool that reads the site", () => {
    assert.match(website, /names another page, never send the id of the open page for it/);
    assert.match(website, /Use the id of that page when the person gave it; otherwise look it up yourself when one of your tools reads the pages of this site\./);
    assert.match(website, /Exactly one match: use its id and name the page you found\./);
    assert.match(website, /A web search gives an address, not the page's id, so it does not count as a match\./);
  });

  it("starts nothing without what the start needs, and says so in plain words", () => {
    assert.match(
      website,
      /Start an agent only when you have what the start needs, from the turn, from this skill, from the person's message or from your lookup, never from memory: the agent's package name, and for a page edit also its input names and the id of the page that is meant\./,
    );
    assert.match(website, /When one of these is missing, or you are not sure which page is meant, start nothing and say so in plain words\./);
    assert.match(website, /For a page that is not open, ask the person to open it on the website and to ask you again there\./);
    assert.match(website, /For an open page without "Agent data", say that you cannot start an edit of this page here\./);
    assert.match(website, /For an agent with no package name, say that you cannot look agents up here\./);
    assert.match(website, /Never ask for an id/);
  });

  it("both places that order `agent_run` first point to this part", () => {
    assert.match(
      section(raw, "## Explicit agent dispatch"),
      /In the chat window on a website, which has no `agent_run`, start the agent with `agent_named_start`; see "In the chat window on a website" above\./,
    );
    assert.match(
      section(dispatch, "## Mandatory dispatch trigger"),
      /In the chat window on a website, which has no `agent_run`, start the agent with `agent_named_start` instead; the part "In the chat window on a website" of the core skill says how\./,
    );
  });

  it("the skill watches the start and the tool list of this window", () => {
    assert.ok(watched("primitives").includes("agent_named_start"));
    assert.ok(watched("paths").includes("packages/mcp-server/src/delegated-widget-tool-policy.ts"));
    assert.ok(watched("paths").includes("src/lib/lifecycle/named-agent-start-mcp.ts"));
  });
});
