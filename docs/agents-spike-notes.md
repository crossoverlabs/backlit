# Agents spike notes

These notes record the agent spike of 2026-09-06. They are not decisions.
Every position here is provisional and open to challenge. Nothing in this
file is an ADR, and no ADR was written for the spike. The code lives in
`apps/playground/src/agents` and in small additions to `@backlit/sdk`.

## Goal

Let a person talk to an AI agent inside a Backlit app. The agent must use the
data the organization already has, through the MCP servers that third-party
products publish, and through the Backlit app itself. Backlit must govern
what the agent can see and do. Backlit must not become an agent framework,
an ORM, or an HTTP server.

## What Backlit does and does not own

| Backlit owns | Backlit does not own |
| --- | --- |
| The agent declaration | The agent loop |
| The governance seam: which tools exist, and which calls pause | The MCP client |
| The chat as a protocol block | Approvals, memory, and conversation storage |
| The tool definitions of its own views, lookups, and actions | The model provider |
| Audit, later | The stream format between server and browser |

The rule that produced this split: Backlit integrates with an agent runtime
the way it integrates with an HTTP server. Backlit defines the contract, an
adapter speaks the runtime's dialect.

## Runtime evaluation

Four TypeScript frameworks were compared: Mastra, VoltAgent, Flue, and eve.
The Vercel AI SDK was rejected first, because a production agent needs more
than a tool loop. Flue and eve were rejected because both want to own the
process: their own server, their own build, their own durable store. VoltAgent
has the right tool gate but starts its own server.

Mastra was chosen because:

- It mounts into a host-owned Hono or Express server, and it has a custom
  adapter path for AdonisJS. It can also be used with no adapter at all,
  through direct calls, which is what the spike does.
- Its per-server `requireToolApproval` function receives the request context,
  which is where the Backlit user goes.
- It ships memory, storage adapters, workflows with suspend and resume, tool
  approval, guardrails, tracing, evals, schedules, and a tool search
  processor.
- Its model layer is provider neutral through `provider/model` ids.

Cautions recorded: a supply-chain compromise of the `@mastra` npm scope in
June 2026, fast API churn with codemods, no SOC 2 as of early 2026, and a
44-table storage footprint on first use.

## Layers, as built in the playground

1. **Author.** The support agent is a Mastra `Agent` in
   `agents/support.ts`. It declares instructions, a model id, memory, and
   one MCP server. Instructions are a function, so today's date is part of
   them on each request.
2. **Transport.** One host route, `POST /api/agents/support/chat/:threadId`,
   and a `GET` on the same URL for the thread's messages. The routes are
   registered before the Backlit mount, because Backlit's view route matches
   any `GET /api/<resource>/<view>/...`.
3. **Runtime.** `handleChatStream` from `@mastra/ai-sdk` runs the loop and
   streams in the AI SDK UI format. The browser uses `useChat` from
   `@ai-sdk/react`. Mastra's own React package needs Mastra's server routes,
   which the spike does not mount.
4. **Governance.** Two levers. The allow-list removes a tool before the agent
   sees it. The gate, `requireToolApproval` on the MCP server and
   `requireApproval` on a Backlit tool, pauses a call for the person. A
   viewer must approve `ask_question`. An admin runs it. Every Backlit action
   tool pauses.
5. **MCP servers.** DeepWiki, remote and public, stands in for Stripe or
   PostHog until MCP auth is in scope.
6. **UI.** The chat is a Backlit block of kind `agent-chat`, registered as a
   client extension, the way the calendar is. A `conversations` resource
   lists the person's threads and links to the chat view with the thread id.

## Backlit tools

A view, lookup, or action becomes a tool only when its author gives it agent
options. The description is the opt-in. A definition without a description
is not a tool, because a model cannot use what it cannot read.

```ts
customers.view('detail', ['id'], resolver).setAgentOptions({
  description: "Open one customer's profile page. Needs the customer id.",
})
customers.lookup('picker', resolver).setAgentOptions({
  description: 'Find customers by name or email. Returns id, name, and email.',
  search: true,
})
customers.action('update', ['id'], schema, handler).setAgentOptions({
  description: "Change a customer's name, email, or status. Needs the customer id.",
})
```

The SDK returns a tool as data through `toAgentTool()` on each definition
and `toAgentTools()` on a resource:

- `name`: `resource_definition`, for example `customers_detail`. The same
  convention MCP tools arrive with, `server_tool`.
- `description`: the author's sentence.
- `source`: the protocol address without args, `LinkTargetAddress`,
  `LookupTarget`, or `FormActionAddress`. It is protocol data, so it can
  travel to a client or an audit log.
- `input`: JSON Schema. One required string per param, named as the author
  named it, then `query` for a lookup, then the action's own fields from its
  schema through Standard JSON Schema. A param that collides with a field
  fails at build.
- `mutates`: true for an action.

The tool has no execute. A definition cannot run itself, because only the
kernel builds the request context and runs the middleware. The host runs a
tool through the app's public methods, reading `source` to pick the method,
and wraps that in the runtime's tool. `agents/backlit_tools.ts` is that
adapter for Mastra. It keeps the params next to each tool, because the flat
input does not say which keys are the address args.

A run answers with an `AgentToolResult`: `address` with a title for a view,
`data` with rows for a lookup, `response` with the action's own response for
an action. An error response from an action is a result the model reads,
not a crash, so it can say a category exists instead of adding it.

The chat block draws an `address` result with the host's link component and
a `response` result as its notifications. The URL shape stays in the host.

## Findings

- **Parallel tool calls and approval race.** Two calls that both pause emit
  one approval request. Mastra issue 9704. The route sets
  `toolCallConcurrency: 1`. Mastra's automatic sequential fallback did not
  apply, because the MCP tools arrive as per-request toolsets and the check
  reads the tools registered on the agent. Sequential calls are also the
  right interaction for a person who confirms one call at a time.
- **The AI SDK resend helper does not fit sequential pauses.**
  `lastAssistantMessageIsCompleteWithApprovalResponses` waits for every tool
  call in the step to finish. A call that has not started never finishes.
  The block uses its own condition: at least one answer, no pause waiting.
- **The approval card must show the call.** Tool name, every argument. A
  name alone is not something a person can approve.
- **Mastra runs the gate twice per call**: at the pause and again on resume.
  The log shows both.
- **`onFinish` does not fire on a run resumed through the approval path.**
  `onStepFinish` still does. Audit needs a different hook for the end of a
  resumed run.
- **Tool listing costs a round trip per server.** The list is cached for five
  minutes and fetched at start. Caching the superlist is correct while
  credentials are shared; per-user credentials change the key and the
  execute binding.
- **DeepWiki is the slow part.** Ten to fourteen seconds per `ask_question`.
  The model is about two seconds per step.
- **Persistence footprint.** Mastra creates 44 tables at store init and owns
  their shape and migrations. Threads, messages, and workflow snapshots are
  the three the spike uses. Postgres takes a schema name.
  `MastraCompositeStore` routes domains to different backends. A custom
  adapter with only the memory and workflows domains is the escape hatch.
- **The Backlit client sends no custom headers.** It sends cookies. The user
  for the spike travels as the `backlit-user` cookie, which the block
  writes and the middleware reads. A real session works the same way.
- **A tool call runs the middleware again.** Each `renderView` or
  `handleLookup` builds a fresh context and runs the chain with the chat
  request's transport. Values a middleware derives from the transport are
  the same on every call. Values a host set outside the pipeline are not
  guaranteed on resume or in a background run.
- **Streaming markdown.** The assistant's text is drawn with Streamdown,
  which handles unterminated markdown while a stream runs and reads the coss
  theme tokens. Code highlighting, math, and Mermaid are plugins that are
  not installed.

## Positions taken during the spike, all open to challenge

1. Mastra is the agent runtime. Backlit writes glue, not a loop.
2. Backlit owns no agent storage. Conversation data lives in Mastra's
   schema, read through Mastra's API.
3. Opt-in per definition, with a description, instead of exposing every
   view. Reads, searches, and writes follow one rule.
4. One tool per exposed definition, not four generic discovery tools. Typed
   input, named tools, governance by name. Deferred loading with a search
   tool handles growth: Mastra's `ToolSearchProcessor` is provider neutral
   and has a per-request filter hook, and Claude's server-side tool search
   is an optimization when the host runs Claude.
5. Eager and lazy is an agent decision, not a resource decision. Lazy is the
   default, eager is a short list on the agent.
6. Tool definitions are data without execute. The host executes through the
   app's public methods. A runtime adapter wraps.
7. The tool source is the protocol address union, not a new record and not
   the SDK definition.
8. `toolCallConcurrency: 1` for any agent with a pausable tool.
9. The person confirms their own agent's calls. A flow where another person
   approves is a queue, not a chat card, and a separate design.

## Open questions

- **Middleware once per chat request, or once per tool call.** Virk's
  position: the pipeline must run before the request is handed to Mastra,
  and a tool call must reuse that context without running the chain again.
  This needs values on the request context that a middleware sets and a
  child context that inherits them. It is the "host state on context"
  roadmap item, and the first consumer that cannot do without it. Held back
  until the design is decided.
- **Where the user lives.** Today a cookie and an async-local store in the
  playground. The SDK has no user slot.
- **Background and scheduled runs.** No transport, no cookie. The user must
  come from a stored principal. Out of scope until the user slot exists.
- **Asking the person mid-tool.** An action called with an incomplete
  payload should show its form in the chat and resume with the answer. An
  `ask` result kind was proposed, mapped to Mastra's suspend with a resume
  schema. Not built.
- **Progress from a long tool and results as blocks.** A `node` result kind
  and a report hook were proposed. Not built.
- **The `search` flag.** Recorded on a lookup's agent options, not yet used.
  The search tool is still named after the lookup, `customers_picker`.
- **Lookup rows for a model.** A ref field arrives in the protocol's
  reference shape, a value and args. A plain name would read better in a
  tool result.
- **Which tools stay eager, and the tool search processor.** Neither is
  wired. All six Backlit tools plus the MCP tools are eager today.
- **Backlit as an MCP server.** The same tool list served over MCP through
  Mastra's `MCPServer` for callers outside the process. Needs MCP auth.
- **MCP auth.** Shared org credentials or per-user OAuth. Per-user changes
  the tool cache key and the execute binding.
- **AdonisJS host.** Path 1, direct calls with no adapter, is expected to
  work. Not tried.
- **Where the adapter lives.** `apps/playground/src/agents/backlit_tools.ts`
  now. `@backlit/mastra` later, if the shape survives.
- **Nothing is written.** The playground's actions do not persist, so an
  added category is gone on the next search. Same as before the spike.

## How to run it

```
pnpm --filter @backlit/playground dev:all
```

The API key is read from `apps/playground/.env`. The sidebar has
Conversations and New conversation. The user field on the chat page takes
`name:role`, for example `virk:admin` or `sam:viewer`. The gate logs each
decision in the server terminal with a clock. `scripts/probe_approval.mjs`
replays an approval round-trip against a running server and prints the
stream events.
