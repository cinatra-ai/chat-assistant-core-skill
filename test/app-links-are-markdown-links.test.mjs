// AN APP PAGE IS LINKED IN ONE WAY (cinatra#5375).
//
// The text told the model to write the address of an account, a contact or a
// startup as a bare path on its own line, because an info card would take its
// place. No extension declares such a card, so the person got a line that opens
// no record. Every app page is linked with markdown link syntax now.
// These cases read every page the package ships.

import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SKILL_DIR = path.join(ROOT, "skills", "chat-assistant-core");
const REFERENCES_DIR = path.join(SKILL_DIR, "references");

const pages = [
  path.join(ROOT, "README.md"),
  path.join(SKILL_DIR, "SKILL.md"),
  ...readdirSync(REFERENCES_DIR).filter((f) => f.endsWith(".md")).map((f) => path.join(REFERENCES_DIR, f)),
].map((file) => ({ name: path.relative(ROOT, file), text: readFileSync(file, "utf8") }));

/** The part of the core text about links, on one line. */
function linkSection() {
  const skill = pages.find((p) => p.name.endsWith("SKILL.md")).text;
  const start = skill.indexOf("## Linking to app pages");
  assert.notEqual(start, -1, "the core text has its part about links");
  return skill.slice(start, skill.indexOf("\n## ", start + 1)).replace(/\s+/g, " ");
}

describe("links to app pages (cinatra#5375)", () => {
  it("no shipped page names the address of an account, a contact or a startup", () => {
    const found = pages.flatMap(({ name, text }) =>
      [...text.matchAll(/\/(?:accounts|contacts|startups)\/[^\s`)]*/g)].map((m) => `${name}: ${m[0]}`),
    );
    assert.deepEqual(found, []);
  });

  it("asks for a markdown link for every page and never for a bare path", () => {
    const section = linkSection();
    assert.match(section, /ALWAYS use markdown link syntax `\[descriptive label\]\(\/path\)`/);
    assert.match(section, /Never emit a bare URL\./);
    assert.doesNotMatch(section, /except in the first case|Case \d|raw path|own line|embed/i);
  });
});
