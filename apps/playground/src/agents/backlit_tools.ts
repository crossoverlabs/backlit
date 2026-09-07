import { createTool } from '@mastra/core/tools'
import { toStandardSchema } from '@mastra/core/schema'
import type { ToolsInput } from '@mastra/core/agent'
import { E_AGENT_TOOL_FAILED } from '@backlit/sdk'
import type { App } from '@backlit/sdk'
import type { AgentTool, AgentToolResult, Transport } from '@backlit/sdk/types'

/*
 * The adapter between Backlit tools and Mastra, for the spike. Backlit hands
 * out tool definitions as data. This module runs one by reading its source
 * and calling the app's public method for that kind, and wraps each in a
 * Mastra tool so the agent can call it. Every run goes through the app, so
 * middleware and the user apply the way they do for a page.
 */

/**
 * One tool with the params of the definition it came from. The tool's input
 * is one flat object, and the params say which of its keys are the address
 * args and in what order. The rest is the query or the payload.
 */
export type BacklitTool = {
  tool: AgentTool
  params: readonly string[]
}

/** The address args of a call, in declared order. */
function argsOf(params: readonly string[], input: Record<string, unknown>): string[] {
  return params.map((name) => String(input[name]))
}

/** The input without the address args: a lookup's query, an action's payload. */
function payloadOf(params: readonly string[], input: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(input).filter(([key]) => !params.includes(key)))
}

/** The tool error for a response that is not the success the tool expected. */
function failed(tool: AgentTool, response: { kind: string; code?: string }) {
  return new E_AGENT_TOOL_FAILED([tool.name, response.code ?? response.kind])
}

/**
 * Runs one Backlit tool through the app. A link source renders the view and
 * answers with its address and title. A lookup source runs the lookup and
 * answers with its rows. An action source runs the action and answers with
 * its response, the same one a form would get. An error response becomes a
 * tool error the model can read.
 */
async function runBacklitTool(
  app: App<any>,
  { tool, params }: BacklitTool,
  input: Record<string, unknown>,
  transport: Transport
): Promise<AgentToolResult> {
  const args = argsOf(params, input)

  if ('view' in tool.source) {
    const { resource, view } = tool.source
    const response = await app.renderView(resource, view, args, transport)

    if (response.kind !== 'success' || response.node?.kind !== 'view') {
      throw failed(tool, response)
    }

    return {
      kind: 'address',
      address: { resource, view, args, key: [resource, view, ...args].join('/') },
      ...(response.node.title !== undefined && { title: response.node.title }),
    }
  }

  if ('action' in tool.source) {
    const { resource, action } = tool.source
    const response = await app.handleAction(
      resource,
      action,
      payloadOf(params, input),
      args,
      transport
    )
    return { kind: 'response', response }
  }

  const { resource, name } = tool.source
  const response = await app.handleLookup(resource, name, String(input.query), args, transport)

  if (response.kind !== 'success' || response.node?.kind !== 'lookup') {
    throw failed(tool, response)
  }

  return { kind: 'data', value: response.node.data }
}

/**
 * Every Backlit tool of the app, each with its definition's params. It loads
 * each resource, because the tools live on the definitions. The caller keeps
 * the list for the process: the definitions do not change while it runs.
 */
export async function collectBacklitTools(app: App<any>): Promise<BacklitTool[]> {
  const tools: BacklitTool[] = []

  for (const name of app.resourceNames()) {
    // The app types the name against its registered resources. This walks
    // every name, so the result is read as the parts it needs.
    const resource = (await app.loadResource(name as never)) as {
      views(): { params: readonly string[]; toAgentTool(): AgentTool | undefined }[]
      lookups(): { params: readonly string[]; toAgentTool(): AgentTool | undefined }[]
      actions(): { params: readonly string[]; toAgentTool(): AgentTool | undefined }[]
    }

    for (const definition of [...resource.views(), ...resource.lookups(), ...resource.actions()]) {
      const tool = definition.toAgentTool()
      if (tool !== undefined) {
        tools.push({ tool, params: definition.params })
      }
    }
  }

  return tools
}

/**
 * The Backlit tools as a Mastra toolset for one request. The transport is
 * the request's, so each run carries the same user a page request would.
 * The JSON Schema input becomes the standard schema Mastra validates a call
 * against before execute runs.
 */
export function toMastraToolset(
  app: App<any>,
  tools: BacklitTool[],
  transport: Transport
): ToolsInput {
  return Object.fromEntries(
    tools.map((entry) => [
      entry.tool.name,
      createTool({
        id: entry.tool.name,
        description: entry.tool.description,
        inputSchema: toStandardSchema(entry.tool.input),
        // A tool that changes data pauses for the person's approval. The
        // reads run on their own.
        requireApproval: entry.tool.mutates,
        execute: async (input) =>
          runBacklitTool(app, entry, input as Record<string, unknown>, transport),
      }),
    ])
  )
}
