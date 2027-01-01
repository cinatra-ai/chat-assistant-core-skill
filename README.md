# Cinatra Chat Assistant Core Skill

The Cinatra chat assistant's always-loaded core: personality, response formatting, charts, platform capabilities, CMS content editing, critical rules, app-page linking, conversational flow, implementation bridging, tool usage, @mention routing, and credential safety. Its router also carries six concern skills as one-hop references, all in one bundle: agent dispatch, run replies, extension discovery, artifact creation, appointment-schedule CTAs, and the hand-off of a new agent to the author agent.

**Install:** Install `@cinatra-ai/chat-assistant-core-skill` in your Cinatra instance; assistants whose skill bundle lists the `chat-assistant-core` slug pick it up from the catalog.

**Usage:** The assistant's baseline system behavior, loaded on every turn and never invoked directly. Task guidance is read on demand from the bundled references or the separate concern-skill bundles the router names.

**Configuration:** None. The skill carries no credentials and reads no settings; the platform supplies the tools it names.

**Development:** `node --test test/*.test.mjs` runs the tests; CI validates the manifest. The router is `skills/chat-assistant-core/SKILL.md`, the absorbed sub-skills are in `references/` beside it.

**Troubleshooting:** No baseline behavior means the bundle is not mounted: check that the assistant's skill bundle lists `chat-assistant-core`. If dispatch, run-reply, or discovery guidance drifts from the live platform, compare the references with this repository's current revision.

## Works with

- The Cinatra chat assistant (the default chat responder)
- The Cinatra MCP agent, artifact, and extension-discovery tool surfaces

## Capabilities

- Hold the assistant's always-loaded baseline: personality, formatting, charts, and critical rules
- Route CMS prose edits through the content-editor agents and report real terminal results
- Dispatch installed agents by package name, then say the platform's own message back; the run's card in the conversation shows progress
- Climb the full extension-discovery ladder and scope answers to the surfaces probed
- Create semantic artifacts through the installed artifact extension's authoring path
- Persist booking-page URLs as campaign CTAs and keep credential handling safe by default
- Hand a request for a new agent, once the user confirms it, to the author agent, which drafts it and files it as a proposal for an administrator; the chat drafts no agent itself
