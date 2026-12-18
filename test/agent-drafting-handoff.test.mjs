// THE CHAT HANDS AGENT DRAFTING TO THE AUTHOR AGENT (cinatra#6322).
//
// The chat assistant does not draft a new agent. It recognises the request,
// confirms it with the user and starts the author agent, which drafts the
// package with its own drafting skill and files it as a proposal once the user
// releases it. These cases pin that: the hand-off reference exists and is
// routed, it starts the author agent through agent_run after a confirmation,
// and no page this package ships carries agent-drafting instructions (the flow
// format, a package file template, a call of the proposal tool with a draft).
//
// Every assertion reads WHITESPACE-NORMALIZED text, so a line rewrap is not a
// failure; only the words are pinned.

import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SKILL_DIR = path.join(ROOT, "skills", "chat-assistant-core");
const ROUTER = path.join(SKILL_DIR, "SKILL.md");
const HANDOFF = path.join(SKILL_DIR, "references", "chat-extension-authoring.md");

const read = (p) => readFileSync(p, "utf8").replace(/\s+/g, " ");

/** Every markdown page this package ships (README.md included: npm publishes it). */
function shippedPages() {
  const pages = [{ name: "README.md", text: read(path.join(ROOT, "README.md")) }];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".md")) pages.push({ name: path.relative(ROOT, full), text: read(full) });
    }
  };
  walk(path.join(ROOT, "skills"));
  return pages;
}

describe("the hand-off of a new agent to the author agent", () => {
  it("is a reference the router lists and names with its cat path", () => {
    const router = read(ROUTER);
    assert.match(router, /reference: references\/chat-extension-authoring\.md/);
    assert.match(router, /cat \/skills\/chat-assistant-core\/references\/chat-extension-authoring\.md/);
  });

  it("confirms with the user, then starts the author agent through agent_run", () => {
    const text = read(HANDOFF);
    assert.match(text, /Start nothing until the user's latest reply explicitly confirms that question\./);
    assert.match(text, /"packageName": "@cinatra-ai\/author-agent"/);
    assert.match(text, /say the platform's `message` back exactly as it is written, add nothing, and do not poll/);
  });

  it("forbids the chat to draft or to file a draft of its own", () => {
    const text = read(HANDOFF);
    assert.match(
      text,
      /Never write a flow, a `package\.json`, a skill text or any other part of a package yourself, and never call `agent_creation_request_propose` or `agent_creation_request_edit` with a draft of your own/,
    );
  });
});

describe("no page this package ships carries agent-drafting instructions", () => {
  // The marks of drafting guidance: the flow format's own keys, and the retired
  // chat drafting skill the router used to send the model to.
  const DRAFTING_MARKS = [
    /agentspec_version/,
    /\$referenced_components/,
    /"component_type"/,
    /StartNode/,
    /chat-agent-authoring/,
    /OAS Flow scaffold/,
  ];

  for (const { name, text } of shippedPages()) {
    it(`${name} holds none`, () => {
      for (const mark of DRAFTING_MARKS) {
        assert.doesNotMatch(text, mark, `${name} carries a drafting mark: ${mark}`);
      }
    });
  }
});
