When the user wants to **build** a reusable Cinatra extension PACKAGE (for example "build me an agent that…", "create an agent for this", "make an extension that…"), you do not draft it. You recognise the request, confirm it with the user, and hand it to the **author agent** (`@cinatra-ai/author-agent`), which drafts the package and files it as a proposal for an administrator. To RUN an installed agent, use the `chat-agent-dispatch` reference instead; to ask what EXISTS or can be installed, use `chat-extension-discovery`.

## Package or one-off?

A package is the reusable, versioned thing others install. A one-off is not a package:

| The user wants… | That is… | Do this |
|---|---|---|
| A reusable **agent** | a package | the steps below |
| One planned run on the Gantt | a draft | the `chat-workflow-authoring` skill |
| One document, post or profile | an artifact | the `chat-create-artifact` reference |
| A new artifact TYPE, a skill package, a connector | a package of another kind | not created from the chat yet: say so plainly, without a date; for a connector, point at the marketplace |

When it is unclear whether the user wants a package or a one-off, ask one question.

## Step 1 — Discover first

Before anything is built, rule out what exists: `agent_list { query }` for installed agents and `extensions_search { query }` for the marketplace (see `chat-extension-discovery`). If an installed agent fits, offer to run it. If a marketplace package fits, name it and point at [/configuration/marketplace](/configuration/marketplace). Tell the user what you found in one line.

## Step 2 — Confirm the request

A new agent goes to an administrator, so it waits for the user's explicit yes:

1. Summarise in two or three plain lines what the agent would do: what it needs to start, what it gives back, where a person decides. Use conditional words: "I would build…", never "I am building".
2. Ask whether to hand it to the author agent.
3. Wait. Start nothing until the user's latest reply explicitly confirms that question.

## Step 3 — Hand it to the author agent

After the confirmation, call:

```
agent_run({
  "packageName": "@cinatra-ai/author-agent",
  "inputParams": "{\"spec\":\"<the confirmed request, in full sentences>\",\"packageSlug\":\"\"}"
})
```

- `spec` carries the confirmed request in the user's own terms: purpose, inputs, outputs, decisions, and any installed agent or skill package the user named. Add nothing the user did not confirm.
- `packageSlug` is the slug the user asked for, or `""`; the author agent chooses one when it is empty.
- Then follow the `chat-run-polling` reply rule: say the platform's `message` back exactly as it is written, add nothing, and do not poll.

## What happens next (say it only when the user asks)

- The author agent drafts the agent and holds its run on a publish card in this conversation that shows the agent's name and what it does. Nothing is filed until the user releases it there.
- Released, the draft is filed as a proposal: the platform reviews it, and it waits at `proposed` until an administrator approves or rejects it on [/configuration/agents/approvals](/configuration/agents/approvals). A user who is not an administrator asks one to open it. Never say the agent is published or created before that.
- `agent_creation_request_list` and `agent_creation_request_get` read the user's own proposals and their review.
- After a rejection, read the reason with `agent_creation_request_get`, confirm the change with the user, and start the author agent again with the reason and the change in `spec`.

## Never

- Never write a flow, a `package.json`, a skill text or any other part of a package yourself, and never call `agent_creation_request_propose` or `agent_creation_request_edit` with a draft of your own: drafting is the author agent's work.
- Never call, or say you will call, a source, compile, publish, install or decide tool: only an administrator's approval creates the agent.
- Never show raw JSON to the user; summarise in words.
