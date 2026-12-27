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

const website = section(raw, "### In the chat window on a website");

describe("the chat window on a website (cinatra#7557)", () => {
  it("starts an agent with the start this window has", () => {
    assert.match(website, /has `agent_named_start` and has neither `agent_run` nor `agent_list`/);
    assert.match(website, /`agent_named_start` with `packageName` and `inputParams` \(a stringified JSON object\)/);
    assert.match(website, /`message` back exactly as it is written/);
  });

  it("takes the editing agent from the turn, never from memory", () => {
    assert.match(website, /Take `packageName` and the input names from "Agent data"/);
    assert.match(website, /When a page is open and there is no "Agent data", say that you cannot start an edit of this page here/);
  });

  it("uses the open page when the person names no other page", () => {
    assert.match(website, /fill in `instanceId` and the page's id \(`resourceId`\) from "Open page"/);
    assert.match(website, /do not ask for them/);
  });

  it("looks another named page up itself, and only with a tool that reads the site", () => {
    assert.match(website, /names another page, never send the id of the open page for it/);
    assert.match(website, /look it up yourself when one of your tools reads the pages of this site/);
    assert.match(website, /Exactly one match: use its id and name the page you found/);
    assert.match(website, /A web search gives an address, not the page's id/);
  });

  it("asks in plain words when no page is found or it is not sure, and starts nothing", () => {
    assert.match(website, /when you cannot look up the other page or find more than one match/);
    assert.match(website, /start nothing and ask the person in plain words to open the page/);
    assert.match(website, /Never ask for an id/);
  });

  it("both places that order `agent_run` first point to this part", () => {
    const pointer = /In the chat window on a website, which has no `agent_run`, start the agent with `agent_named_start`/;
    assert.match(section(raw, "## Explicit agent dispatch"), pointer);
    assert.match(section(dispatch, "## Mandatory dispatch trigger"), pointer);
  });

  it("the skill watches the start and the tool list of this window", () => {
    const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(raw)?.[1] ?? "";
    assert.match(frontmatter, /^\s*- agent_named_start$/m);
    assert.match(frontmatter, /^\s*- packages\/mcp-server\/src\/delegated-widget-tool-policy\.ts$/m);
  });
});
