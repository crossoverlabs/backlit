/*
 * Probe for the approval round-trip. Run it while the playground server is
 * up:
 *
 *   node apps/playground/scripts/probe_approval.mjs
 *
 * Step 1 sends a question that makes the model call `ask_question` twice, as
 * the viewer, and prints every stream event. Step 2 approves the first paused
 * call the way the page does, resends the conversation, and prints every
 * event of the resumed stream. The output is what the page sees.
 */

const URL = process.env.PROBE_URL ?? 'http://localhost:3000/api/agents/support/chat'
const USER = process.env.PROBE_USER ?? 'sam:viewer'
const QUESTION =
  'Use the ask_question tool twice: once on adonisjs/core asking what a middleware is, and once on honojs/hono asking what a middleware is. Then compare them in two sentences.'

/** Sends one chat request and returns the parsed stream events. */
async function chat(messages) {
  const response = await fetch(URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Backlit-User': USER },
    body: JSON.stringify({ messages, trigger: 'submit-message' }),
  })

  console.log(`HTTP ${response.status}`)
  const text = await response.text()
  const events = []

  for (const line of text.split('\n')) {
    if (!line.startsWith('data: ')) continue
    const data = line.slice(6)
    if (data === '[DONE]') break
    events.push(JSON.parse(data))
  }

  return events
}

/** Prints one line per event with the fields that matter. */
function print(events) {
  for (const event of events) {
    const fields = []
    for (const key of ['messageId', 'toolCallId', 'toolName', 'approvalId', 'id', 'errorText']) {
      if (event[key] !== undefined) fields.push(`${key}=${event[key]}`)
    }
    if (event.type === 'text-delta') continue
    console.log(`  ${event.type}${fields.length ? '  ' + fields.join(' ') : ''}`)
  }
}

/** Rebuilds the assistant message from the events, the way the page does. */
function assistantMessage(events) {
  const start = events.find((event) => event.type === 'start')
  const tools = new Map()

  for (const event of events) {
    if (event.type === 'tool-input-available') {
      tools.set(event.toolCallId, {
        type: `tool-${event.toolName}`,
        toolCallId: event.toolCallId,
        state: 'input-available',
        input: event.input,
      })
    }
    if (event.type === 'tool-approval-request') {
      const part = tools.get(event.toolCallId)
      if (part) {
        part.state = 'approval-requested'
        part.approval = { id: event.approvalId }
      }
    }
  }

  return { id: start?.messageId ?? 'assistant-1', role: 'assistant', parts: [...tools.values()] }
}

const user = { id: 'user-1', role: 'user', parts: [{ type: 'text', text: QUESTION }] }

console.log('Step 1: question')
const first = await chat([user])
print(first)

const assistant = assistantMessage(first)
const paused = assistant.parts.filter((part) => part.state === 'approval-requested')
console.log(`\nTool parts: ${assistant.parts.length}, paused: ${paused.length}`)

if (paused.length === 0) {
  console.log('Nothing to approve. Stop.')
  process.exit(0)
}

// Approve the first paused call only, as a person clicking one card would.
paused[0].state = 'approval-responded'
paused[0].approval.approved = true

console.log('\nStep 2: approve the first paused call and resend')
const second = await chat([user, assistant])
print(second)

const textLength = second
  .filter((event) => event.type === 'text-delta')
  .reduce((sum, event) => sum + (event.delta?.length ?? 0), 0)
console.log(`\nText streamed in step 2: ${textLength} characters`)
