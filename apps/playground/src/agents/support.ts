import { fileURLToPath } from 'node:url'
import { Agent, convertMessages } from '@mastra/core/agent'
import type { ToolsetsInput } from '@mastra/core/agent'
import type { ModelRouterModelId } from '@mastra/core/llm'
import { Mastra } from '@mastra/core/mastra'
import type { StorageThreadType } from '@mastra/core/memory'
import { RequestContext } from '@mastra/core/request-context'
import { LibSQLStore } from '@mastra/libsql'
import { MCPClient } from '@mastra/mcp'
import type { RequireToolApprovalContext } from '@mastra/mcp'
import { Memory } from '@mastra/memory'

/*
 * The support agent spike. It proves four things inside the host process:
 *
 * - Mastra runs as a library. There is no Mastra build step and no adapter.
 * - The MCP server is connected here, on the server. The browser never sees
 *   its URL or its tool list.
 * - The agent sees only the tools in the allow-list below.
 * - The approval gate reads the Backlit user from the request context and
 *   decides before a tool runs.
 *
 * The SDK has no user on its request context yet. Until it does, the chat
 * route reads a user from a header and puts it here. That is the one line
 * that changes when the SDK supplies the user.
 */

/** The user the chat route reads from the request. */
export type AgentUser = {
  name: string
  role: 'admin' | 'viewer'
}

/** The values the request context carries into the agent and the gate. */
export type AgentRequestValues = {
  user: AgentUser
}

/**
 * The tools each declared server may offer to the agent, by server name.
 * A tool that is not listed is removed before the agent sees the toolset.
 * DeepWiki also serves `read_wiki_contents`, which is left out on purpose to
 * show the removal.
 */
const allowedTools: Record<string, readonly string[]> = {
  deepwiki: ['read_wiki_structure', 'ask_question'],
}

/**
 * The gate. Mastra calls it before each tool call on the server it is
 * declared on. `true` pauses the call for approval, `false` lets it run.
 *
 * The rule for the spike: an admin runs every allowed tool. A viewer must
 * approve `ask_question`, because that tool sends a question to a model on
 * the remote side. Every decision is logged, which stands in for the
 * lifecycle event the SDK will emit.
 */
function needsApproval(ctx: RequireToolApprovalContext): boolean {
  const user = ctx.requestContext?.user as AgentUser | undefined
  const decision = user?.role !== 'admin' && ctx.toolName === 'ask_question'

  const clock = new Date().toISOString().slice(11, 23)
  console.log(
    `[agent gate] ${clock} ${user?.name ?? 'anonymous'} (${user?.role ?? 'no role'}) -> ${ctx.toolName}: ${decision ? 'needs approval' : 'allowed'}`
  )

  return decision
}

/** Milliseconds since a start mark, as text for a log line. */
function elapsed(since: number): string {
  return `${Math.round(performance.now() - since)}ms`
}

/**
 * Wraps a tool's execute so each call logs how long the remote server took.
 * The tool object is Mastra's own, so the function is replaced in place
 * rather than copied onto a new object.
 */
function timeTool(server: string, name: string, tool: ToolsetsInput[string][string]): void {
  const target = tool as { execute?: (...args: unknown[]) => Promise<unknown> }
  const execute = target.execute
  if (!execute) return

  target.execute = async (...args) => {
    const started = performance.now()
    try {
      return await execute.apply(tool, args)
    } finally {
      console.log(`[agent time] ${server}.${name} ran in ${elapsed(started)}`)
    }
  }
}

/**
 * Removes every tool that the allow-list does not name, and times the ones
 * that stay. The result is the `toolsets` value the agent runs with.
 */
function narrowToolsets(toolsets: ToolsetsInput): ToolsetsInput {
  const narrowed: ToolsetsInput = {}

  for (const [server, tools] of Object.entries(toolsets)) {
    const allowed = allowedTools[server] ?? []
    narrowed[server] = Object.fromEntries(
      Object.entries(tools).filter(([name]) => allowed.includes(name))
    )

    for (const [name, tool] of Object.entries(narrowed[server])) {
      timeTool(server, name, tool)
    }
  }

  return narrowed
}

/**
 * The one MCP connection of the spike. DeepWiki is remote, public, and needs
 * no credentials, so it stands in for Stripe or PostHog until MCP auth is in
 * scope. The gate is declared on the server, so it applies to every tool
 * the server offers.
 */
const mcp = new MCPClient({
  id: 'support',
  servers: {
    deepwiki: {
      url: new URL('https://mcp.deepwiki.com/mcp'),
      requireToolApproval: needsApproval,
    },
  },
})

/**
 * Where conversations, messages, and paused runs are kept: one LibSQL file
 * in the playground's data directory. Postgres is the same tables behind a
 * different URL. Open the file to see the footprint Mastra leaves in a host
 * database.
 */
const storage = new LibSQLStore({
  id: 'playground',
  url: `file:${fileURLToPath(new URL('../data/mastra.db', import.meta.url))}`,
})

/**
 * What the agent remembers. The last twenty messages of a thread go to the
 * model on each turn. A thread gets a title from its first message, made by
 * the agent's own model, so the conversation list has something to show.
 */
const memory = new Memory({
  storage,
  options: {
    lastMessages: 20,
    generateTitle: true,
  },
})

/**
 * The agent. The model is a Mastra router id, so the provider is a host
 * decision. Mastra reads the provider key from the environment.
 */
const support = new Agent({
  id: 'support',
  name: 'Support assistant',
  // The date is part of the instructions, so "this week" has a meaning. It
  // is read on each request, not once at start.
  instructions: () =>
    [
      `Today is ${new Date().toISOString().slice(0, 10)}.`,
      'You help the Backlit Commerce team.',
      'Use the DeepWiki tools to answer questions about open source repositories.',
      'Use the app tools to find records, open their pages, or change them.',
      'Before you add a record, search for it first and add it only when it is missing.',
      'When a tool answers with an address, the page shows it as a link. Say what the link opens.',
      'Answer in short plain sentences.',
    ].join(' '),
  model: (process.env.PLAYGROUND_AGENT_MODEL ?? 'anthropic/claude-sonnet-5') as ModelRouterModelId,
  memory,
})

/**
 * The stored conversations of one user, newest first. The user's name is the
 * memory resource id, which is what keeps one user's threads apart from
 * another's: the list asks for one resource, and the chat route writes under
 * the same one.
 */
export async function listConversations(user: AgentUser): Promise<StorageThreadType[]> {
  const { threads } = await memory.listThreads({
    filter: { resourceId: user.name },
    perPage: false,
  })

  return threads.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
}

/**
 * The messages of one stored conversation, oldest first, in the shape the
 * browser hook keeps. The user is passed as the resource, so a thread that
 * belongs to someone else answers as empty rather than as theirs.
 */
export async function listThreadMessages(user: AgentUser, threadId: string): Promise<unknown[]> {
  const thread = await memory.getThreadById({ threadId })
  if (thread === null || thread.resourceId !== user.name) return []

  const { messages } = await memory.recall({
    threadId,
    resourceId: user.name,
    perPage: false,
  })

  const ordered = [...messages].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
  return convertMessages(ordered).to('AIV6.UI')
}

/** How long a listed toolset is kept before the servers are asked again. */
const TOOLSETS_TTL_MS = 5 * 60 * 1000

/** The toolsets in use, with the moment they were listed. */
let toolsetsCache: { listedAt: number; value: Promise<ToolsetsInput> } | undefined

/**
 * The toolsets the agent runs with. The servers are asked once, and the
 * answer is kept for five minutes, because listing tools is a network round
 * trip to each server and the list changes rarely. The allow-list is applied
 * to each fresh answer, so a tool a server adds later is still removed. A
 * failed listing is not kept, so the next request asks again.
 */
export function supportToolsets(): Promise<ToolsetsInput> {
  const now = performance.now()

  if (toolsetsCache === undefined || now - toolsetsCache.listedAt > TOOLSETS_TTL_MS) {
    const started = now
    const value = mcp.listToolsets().then((toolsets) => {
      console.log(`[agent time] tool list refreshed in ${elapsed(started)}`)
      return narrowToolsets(toolsets)
    })
    value.catch(() => {
      toolsetsCache = undefined
    })
    toolsetsCache = { listedAt: now, value }
  }

  return toolsetsCache.value
}

/** Builds the request context the gate and the agent read the user from. */
export function supportRequestContext(user: AgentUser): RequestContext<AgentRequestValues> {
  return new RequestContext<AgentRequestValues>([['user', user]])
}

/** The Mastra instance the chat route streams from. */
export const mastra = new Mastra({
  agents: { support },
  storage,
  logger: false,
})
