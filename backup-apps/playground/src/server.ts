import { Hono } from 'hono'
import type { Context } from 'hono'
import { getCookie } from 'hono/cookie'
import { serve } from '@hono/node-server'
import { HttpRequest } from '@backlit/sdk'
import type { Transport } from '@backlit/sdk/types'
import { backlitRoutes } from '@backlit/hono'
import { handleChatStream } from '@mastra/ai-sdk'
import { createUIMessageStreamResponse } from 'ai'

import { app as backlit } from './app.ts'
import { collectBacklitTools, toMastraToolset } from './agents/backlit_tools.ts'
import { parseAgentUser } from './agents/current_user.ts'
import {
  listThreadMessages,
  mastra,
  supportRequestContext,
  supportToolsets,
} from './agents/support.ts'

/*
 * The playground host: the adapter supplies the route mounts ([[0101]],
 * [[0109]]), and this file owns the URL scheme and the server.
 *
 * The wire routes are mounted under `/api` so they never collide with the SPA's
 * own URLs: `/users/list` is a client route in the browser and, unprefixed,
 * would also be the view endpoint. Vite serves the client and proxies `/api`
 * here, and the client is pointed at `/api` to match ([[0023]] — the web host
 * owns the URL scheme).
 */
const server = new Hono()

/**
 * The transport a Backlit tool runs with: the chat request's own, so the
 * middleware reads the same cookie and headers a page request carries. It
 * is the same shape the Hono adapter builds for a view request.
 */
function toTransport(c: Context): Transport {
  return {
    request: new HttpRequest({
      query: () => c.req.query(),
      headers: () => c.req.header(),
      cookies: () => getCookie(c),
      json: () => c.req.json(),
      formdata: () => c.req.formData(),
    }),
  }
}

/**
 * The Backlit tools of the app, collected once. The definitions do not
 * change while the process runs, so the first request pays the resource
 * imports and every later one reuses the list.
 */
const backlitTools = collectBacklitTools(backlit)

/*
 * The agent chat route of the spike. It is a host route, not a Backlit
 * method: the SDK has no agent yet, so the host owns the URL and the
 * handler. The handler builds the request context from the user, narrows
 * the MCP toolsets, and streams the agent in the AI SDK UI format the
 * browser hook reads. Every tool call runs here, inside this process.
 *
 * The thread id in the URL is the stored conversation. Mastra loads its
 * history and saves the new turn under it, keyed by the user as the memory
 * resource, so one user's threads never mix with another's.
 *
 * These routes come before the Backlit mount. Backlit's view route matches
 * any `GET /api/<resource>/<view>/...`, so a GET here registered after it
 * would be read as a view named "support" on a resource named "agents".
 */
// The stored messages of one conversation, for the block that opens it.
server.get('/api/agents/support/chat/:threadId', async (c) => {
  const user = parseAgentUser(c.req.header('X-Backlit-User'))
  return c.json(await listThreadMessages(user, c.req.param('threadId')))
})

server.post('/api/agents/support/chat/:threadId', async (c) => {
  const started = performance.now()
  const since = () => `${Math.round(performance.now() - started)}ms`

  const user = parseAgentUser(c.req.header('X-Backlit-User'))
  const params = await c.req.json()
  const toolsets = {
    ...(await supportToolsets()),
    backlit: toMastraToolset(backlit, await backlitTools, toTransport(c)),
  }
  console.log(`[agent time] toolsets ready at ${since()}`)

  const stream = await handleChatStream({
    mastra,
    agentId: 'support',
    version: 'v7',
    params: {
      ...params,
      memory: { thread: c.req.param('threadId'), resource: user.name },
      requestContext: supportRequestContext(user),
      toolsets,
      // One tool call at a time. Two parallel calls that both pause for
      // approval race each other, and only the first request reaches the
      // browser (Mastra issue 9704). Sequential calls give one card per call.
      toolCallConcurrency: 1,
      // Each step is one model call plus the tool calls it made. The tools
      // log their own durations, so the gap between two step lines is the
      // model's share.
      onStepFinish: () => console.log(`[agent time] step finished at ${since()}`),
      onFinish: () => console.log(`[agent time] request finished at ${since()}`),
    },
  })

  return createUIMessageStreamResponse({ stream })
})

server.route('/api', backlitRoutes(backlit))

// The tool list is fetched at start, so the first chat does not pay for it.
// A failure here is logged and the first chat asks again.
supportToolsets().catch((error: unknown) =>
  console.error('[agent] tool list failed at start', error)
)

const port = 3000
serve({ fetch: server.fetch, port })
console.log(`Backlit playground API on http://localhost:${port}`)
