import { Fragment, useEffect, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport, getToolName, isToolUIPart } from 'ai'
import type { UIMessage } from 'ai'
import { MessageSquareIcon } from 'lucide-react'

import {
  Card,
  CardDescription,
  CardHeader,
  CardPanel,
  CardTitle,
  Confirmation,
  ConfirmationAccepted,
  ConfirmationAction,
  ConfirmationActions,
  ConfirmationRejected,
  ConfirmationRequest,
  ConfirmationTitle,
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
  Input,
  Message,
  MessageContent,
  MessageResponse,
  PromptInput,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
  Suggestion,
  Suggestions,
  Tool,
  ToolContent,
  ToolHeader,
  ToolInput,
  ToolOutput,
} from '@backlit/design-system'
import type { ToolPart } from '@backlit/design-system'
import { useBacklit } from '@backlit/ui'
import type { BacklitClientExtension, LinkComponent } from '@backlit/ui/types'
import type { AgentToolResult } from '@backlit/sdk/types'

import type { AgentChatNode } from '../agents/types.ts'

/*
 * The block that draws an `agent-chat` node. Backlit hands it the node, which
 * names the agent and the stored thread, and the block does the rest with
 * the host's chat route: it loads the thread's messages, sends new ones, and
 * shows the stream. It never sees an MCP server, a tool list, or a
 * credential. A tool call appears here only as the stream reports it.
 *
 * The parts of the window come from the design system's chat components,
 * vendored from AI Elements: the conversation that stays pinned while a
 * stream runs, the messages, the tool cards, the approval card, and the
 * composer. This block only decides what goes into them.
 *
 * A node without a thread is a new conversation. The block mints the thread
 * id, and after the first message it moves the browser to the stored
 * address, so a reload lands on the conversation and not on a blank one.
 *
 * The user is typed into a field and sent as a header, because the SDK has
 * no user on its request context yet. The field goes away when it does.
 */

/** The starter prompts an empty conversation offers. */
const STARTERS = [
  'Which purchases came in since July 10?',
  'Find the customer called Alan and open his page.',
  'Add a category called Lamps if it does not exist yet.',
  'What is the structure of the honojs/hono wiki?',
]

/**
 * When the page resends the conversation after an approval answer: at least
 * one paused call has an answer, and no paused call is still waiting.
 *
 * The AI SDK ships a helper for this, but it also waits for every other tool
 * call in the step to finish. Calls run one at a time here, so a call after
 * the paused one has not started yet and never finishes on its own. The
 * server starts it on resume and asks for its approval then.
 */
function everyApprovalAnswered({ messages }: { messages: UIMessage[] }): boolean {
  const last = messages.at(-1)
  if (last?.role !== 'assistant') return false

  const tools = last.parts.filter(isToolUIPart)
  return (
    tools.some((part) => part.state === 'approval-responded') &&
    tools.every((part) => part.state !== 'approval-requested')
  )
}

/** The arguments of a tool call as label and value pairs. */
function argumentsOf(input: unknown): [string, string][] {
  if (input === null || typeof input !== 'object') return []
  return Object.entries(input).map(([key, value]) => [
    key,
    typeof value === 'string' ? value : JSON.stringify(value),
  ])
}

/** Reads a Backlit tool result out of a tool part's output, or nothing. */
function toolResultOf(output: unknown): AgentToolResult | undefined {
  if (output === null || typeof output !== 'object' || !('kind' in output)) return undefined
  const kind = (output as { kind: unknown }).kind
  return kind === 'address' || kind === 'response' || kind === 'data'
    ? (output as AgentToolResult)
    : undefined
}

/** What the page does with one approval answer. */
type ApprovalResponder = (response: { id: string; approved: boolean }) => void

/**
 * What a finished Backlit tool shows in its result. An address is a link
 * drawn with the host's link component, so the URL shape stays in the host.
 * An action response shows its notifications, the same words a form shows.
 * Rows and other data show as the tool's raw output.
 */
function ToolResult({
  result,
  Link,
}: {
  result: AgentToolResult
  Link: LinkComponent
}): React.ReactElement | null {
  if (result.kind === 'address') {
    const { resource, view, args } = result.address
    return (
      <Link resource={resource} view={view} args={args} className="text-sm underline">
        {result.title ?? `${resource} ${view}`}
      </Link>
    )
  }

  if (result.kind === 'response' && 'notifications' in result.response) {
    return (
      <span className="text-sm">
        {result.response.notifications?.map((notice) => notice.text).join(' ')}
      </span>
    )
  }

  return null
}

/**
 * One tool call: the card with its state, and, while the gate holds it, the
 * approval card with every argument the model gave it, so the person
 * approves a specific call and not a name.
 */
function ToolCall({
  part,
  Link,
  respond,
}: {
  part: ToolPart
  Link: LinkComponent
  respond: ApprovalResponder
}): React.ReactElement {
  const name = getToolName(part)
  const result = part.state === 'output-available' ? toolResultOf(part.output) : undefined
  const approval = part.state === 'approval-requested' ? part.approval : undefined

  return (
    <div className="flex flex-col gap-2">
      <Tool defaultOpen={part.state === 'output-error'}>
        {part.type === 'dynamic-tool' ? (
          <ToolHeader type={part.type} state={part.state} toolName={part.toolName} />
        ) : (
          <ToolHeader type={part.type} state={part.state} />
        )}
        <ToolContent>
          <ToolInput input={part.input} />
          <ToolOutput
            output={result ? <ToolResult result={result} Link={Link} /> : part.output}
            errorText={part.errorText}
          />
        </ToolContent>
      </Tool>

      {approval && (
        <Confirmation approval={approval} state={part.state} variant="warning">
          <ConfirmationRequest>
            <ConfirmationTitle>
              The assistant wants to run <strong>{name}</strong> with these values.
            </ConfirmationTitle>
            <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-sm">
              {argumentsOf(part.input).map(([key, value]) => (
                <Fragment key={key}>
                  <dt className="text-muted-foreground">{key}</dt>
                  <dd className="break-words">{value}</dd>
                </Fragment>
              ))}
            </dl>
          </ConfirmationRequest>
          <ConfirmationAccepted>
            <ConfirmationTitle>Approved.</ConfirmationTitle>
          </ConfirmationAccepted>
          <ConfirmationRejected>
            <ConfirmationTitle>Denied.</ConfirmationTitle>
          </ConfirmationRejected>
          <ConfirmationActions>
            <ConfirmationAction
              variant="outline"
              onClick={() => respond({ id: approval.id, approved: false })}
            >
              Deny
            </ConfirmationAction>
            <ConfirmationAction onClick={() => respond({ id: approval.id, approved: true })}>
              Approve
            </ConfirmationAction>
          </ConfirmationActions>
        </Confirmation>
      )}
    </div>
  )
}

/**
 * The parts of one message: the assistant's text as streamed markdown, the
 * person's as plain text, and each tool call as a card.
 */
function MessageParts({
  message,
  streaming,
  respond,
}: {
  message: UIMessage
  streaming: boolean
  respond: ApprovalResponder
}): React.ReactElement {
  const { link: Link } = useBacklit()

  return (
    <>
      {message.parts.map((part, index) => {
        if (part.type === 'text') {
          return message.role === 'assistant' ? (
            <MessageResponse key={index} animated isAnimating={streaming}>
              {part.text}
            </MessageResponse>
          ) : (
            <p key={index} className="whitespace-pre-wrap">
              {part.text}
            </p>
          )
        }

        if (isToolUIPart(part)) {
          return <ToolCall key={index} part={part} Link={Link} respond={respond} />
        }

        return null
      })}
    </>
  )
}

/** The chat route of one agent and thread, on the host. */
function chatUrl(agent: string, threadId: string): string {
  return `/api/agents/${agent}/chat/${threadId}`
}

/**
 * Keeps the typed user where every request can carry it. Backlit's own
 * requests send cookies and nothing else, so the conversations list reads
 * the same user the chat writes under.
 */
function rememberUser(value: string): void {
  document.cookie = `backlit-user=${encodeURIComponent(value)}; path=/; SameSite=Lax`
}

/** The user remembered by an earlier page, or the default for a first visit. */
function rememberedUser(): string {
  const pair = document.cookie
    .split('; ')
    .map((entry) => entry.split('='))
    .find(([name]) => name === 'backlit-user')

  return pair?.[1] ? decodeURIComponent(pair[1]) : 'virk:admin'
}

/** The block for an `agent-chat` node. */
export function AgentChatBlock({ node }: { node: AgentChatNode }): React.ReactElement {
  const navigate = useNavigate()
  const [user, setUser] = useState(rememberedUser)
  const userRef = useRef(user)
  userRef.current = user
  useEffect(() => rememberUser(user), [user])

  // A stored thread keeps its id. A new conversation gets one here, once,
  // and keeps it for the life of the block.
  const [threadId] = useState(() => node.threadId ?? crypto.randomUUID())
  const isNew = node.threadId === undefined

  // The transport reads the header at send time, so a changed user applies
  // to the next message without a new transport. Only the last message is
  // sent: the server holds the thread and loads the rest from memory.
  const [transport] = useState(
    () =>
      new DefaultChatTransport({
        api: chatUrl(node.agent, threadId),
        headers: () => ({ 'X-Backlit-User': userRef.current }),
        prepareSendMessagesRequest: ({ messages, trigger, body }) => ({
          body: { ...body, messages: messages.slice(-1), trigger },
        }),
      })
  )

  // An approval answer is a part on the last assistant message. The hook
  // resends the conversation as soon as every requested approval has one.
  const { messages, setMessages, sendMessage, addToolApprovalResponse, status, stop, error } =
    useChat({
      id: threadId,
      transport,
      sendAutomaticallyWhen: everyApprovalAnswered,
    })
  const busy = status === 'submitted' || status === 'streaming'

  // A stored thread starts with its history. The same route answers a GET
  // with the thread's messages in the shape the hook keeps.
  useEffect(() => {
    if (isNew) return
    const controller = new AbortController()

    fetch(chatUrl(node.agent, threadId), {
      headers: { 'X-Backlit-User': userRef.current },
      signal: controller.signal,
    })
      .then((response) => (response.ok ? response.json() : []))
      .then((history: UIMessage[]) => setMessages(history))
      .catch(() => undefined)

    return () => controller.abort()
  }, [isNew, node.agent, threadId, setMessages])

  const submit = (text: string) => {
    const trimmed = text.trim()
    if (trimmed === '' || busy) return
    void sendMessage({ text: trimmed })

    // The first message of a new conversation makes it a stored one. Move
    // to its address, so a reload or the list finds it. The host owns the
    // URL shape, so the path is written here and nowhere in Backlit.
    if (isNew && messages.length === 0) {
      void navigate({
        to: '/$resource/$view/$',
        params: { resource: 'conversations', view: 'chat', _splat: threadId },
        replace: true,
      })
    }
  }

  return (
    <Card className="mx-auto flex h-[calc(100vh-8rem)] w-full max-w-3xl">
      <CardHeader>
        <CardTitle>Support assistant</CardTitle>
        <CardDescription>
          Ask about customers, orders, categories, or an open source repository.
        </CardDescription>
        <Input
          aria-label="User as name:role"
          value={user}
          onChange={(event) => setUser(event.target.value)}
          placeholder="name:role"
          className="mt-2 max-w-xs"
        />
      </CardHeader>

      <CardPanel className="flex min-h-0 flex-1 flex-col gap-3">
        <Conversation>
          <ConversationContent>
            {messages.length === 0 ? (
              <ConversationEmptyState
                icon={<MessageSquareIcon className="size-8" />}
                title="Nothing asked yet"
                description="Pick a starter or type a question."
              >
                <Suggestions className="mt-4">
                  {STARTERS.map((starter) => (
                    <Suggestion key={starter} suggestion={starter} onClick={submit} />
                  ))}
                </Suggestions>
              </ConversationEmptyState>
            ) : (
              messages.map((message) => (
                <Message key={message.id} from={message.role}>
                  <MessageContent>
                    <MessageParts
                      message={message}
                      streaming={busy && message === messages.at(-1)}
                      respond={(response) => void addToolApprovalResponse(response)}
                    />
                  </MessageContent>
                </Message>
              ))
            )}
            {error && <p className="text-sm text-destructive">{error.message}</p>}
          </ConversationContent>
          <ConversationScrollButton />
        </Conversation>

        <PromptInput onSubmit={(message) => submit(message.text)}>
          <PromptInputTextarea placeholder="Ask the support assistant" />
          <PromptInputFooter>
            <PromptInputTools />
            <PromptInputSubmit status={status} onStop={stop} disabled={busy && !stop} />
          </PromptInputFooter>
        </PromptInput>
      </CardPanel>
    </Card>
  )
}

/**
 * Installs the chat block on the client, under the kind the server emits.
 * The name and version match the server half, which is how the two sides
 * recognise each other at boot.
 */
export const agentChatClient = {
  name: 'agent-chat',
  version: '0.0.0',
  blocks: { 'agent-chat': AgentChatBlock },
} satisfies BacklitClientExtension
