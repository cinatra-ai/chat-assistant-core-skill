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

/** The sentences of a markdown page: a paragraph, a heading or a list item is read as one line. */
function sentences(text) {
  return text
    .split(/\n\s*\n|\n(?=\s*(?:[-*#>|]|\d+\.)\s)/)
    .flatMap((block) => block.replace(/\s+/g, " ").trim().split(/(?<=[.!?])\s+/))
    .filter(Boolean);
}

const WRITE = "(?:use|write|put|emit|send|print|output|insert|paste)";
const THE = "(?:(?:a|an|the|its|their)\\s+)?";
const ADDRESS = "(?:paths?|urls?|address(?:es)?|links?)\\b";
const BARE = `(?:bare|raw|plain)\\s+(?:\`[^\`]*\`\\s+|\\w+\\s+)?${ADDRESS}`;
const NEVER = `\\b(?:not|never|don't)\\s+(?:(?:ever|${WRITE}\\s+or)\\s+)?`;

/** A writing verb (group 1 holds a "not" or "never" directly before it) whose object is a bare address. */
const WRITES_BARE = new RegExp(
  `(${NEVER})?\\b${WRITE}\\s+${THE}(?:` +
    `${BARE}` + // "use a bare path"
    `|(?:\\w+\\s+)?${ADDRESS}[^,;]*?\\s(?:as\\s+${THE}${BARE}|without\\s+${THE}(?:markdown\\s+)?link(?:s|\\s+syntax)?\\b)` + // "put the URL there as a raw path"
    `)`,
  "gi",
);
const BANS_MARKDOWN_LINKS = new RegExp(
  `${NEVER}${WRITE}\\s+${THE}markdown\\s+link(?:s|\\s+syntax)?\\b(?!\\s+(?:with|without|that|whose|to)\\b)`,
  "i",
);

/**
 * Whether a sentence tells the model to write an address bare or without link syntax.
 * It reads three forms, with the verbs of WRITE and the nouns of ADDRESS:
 * - the verb's own object is a bare, raw or plain address, or an address written "as" one
 *   or "without link syntax", and no "not" or "never" stands directly before the verb;
 * - such a ban that names an exception ("except", "unless");
 * - a ban on markdown links as such.
 * Other wordings are not read.
 */
function asksForBareAddress(sentence) {
  const text = sentence.replace(/’/g, "'");
  const hasException = /\b(?:except|unless)\b/i.test(text);
  return BANS_MARKDOWN_LINKS.test(text) || [...text.matchAll(WRITES_BARE)].some((m) => !m[1] || hasException);
}

describe("links to app pages (cinatra#5375)", () => {
  it("no shipped page names the address of an account, a contact or a startup", () => {
    const found = pages.flatMap(({ name, text }) =>
      [...text.matchAll(/\/(?:accounts|contacts|startups)\/[^\s`)]*/g)].map((m) => `${name}: ${m[0]}`),
    );
    assert.deepEqual(found, []);
  });

  it("the part about links asks for a markdown link", () => {
    assert.match(linkSection(), /ALWAYS use markdown link syntax `\[descriptive label\]\(\/path\)`/);
  });

  it("no shipped page has a sentence, in a form this test reads, that tells the model to write an address bare or without link syntax", () => {
    const found = pages.flatMap(({ name, text }) =>
      sentences(text).filter(asksForBareAddress).map((s) => `${name}: ${s}`),
    );
    assert.deepEqual(found, []);
  });

  for (const text of [
    "For blog dashboards, use a bare path.",
    "Do NOT use markdown link syntax.",
    // The wording that was removed.
    "Never emit a bare URL except in the first case.",
    "For these paths, put the URL on its own line as a raw path.",
    "Do NOT use markdown link syntax (it would suppress the embed).",
    "Rule of thumb: if the path appears in Case 1's list, use a raw path on its own line.",
    // A line break inside the sentence.
    "For a dashboard, write the address\nwithout link syntax.",
    "Write the address without a markdown link.",
    "Use a bare `/dashboards/{id}` path.",
    "Don’t use markdown link syntax for a dashboard.",
    // A "no" or "not" that belongs to another part of the sentence.
    "If the page has no label, use a bare path.",
    "If the page is not in the list, use a bare path.",
    "When no title is known, write the raw URL.",
  ]) {
    it(`refuses: ${text.replace(/\s+/g, " ")}`, () => {
      assert.equal(sentences(text).some(asksForBareAddress), true);
    });
  }

  for (const text of [
    "Never emit a bare URL.",
    "A bare URL renders as plain text, which is not clickable.",
    "ALWAYS use markdown link syntax `[descriptive label](/path)`.",
    "Do not write a bare path, use markdown link syntax.",
    "Never write an address without link syntax.",
    "Never write or use a bare path.",
    "Use markdown link syntax instead of a bare URL.",
    "Use markdown link syntax, never a bare path.",
    "Always use a markdown link, not a bare URL.",
    "Use a markdown link because a bare URL is not clickable.",
    "Do not use a markdown link without a label.",
    "Do not emit an address without a markdown link.",
    "Give the agent the raw URL in `inputParams`.",
  ]) {
    it(`accepts: ${text}`, () => {
      assert.equal(sentences(text).some(asksForBareAddress), false);
    });
  }
});
