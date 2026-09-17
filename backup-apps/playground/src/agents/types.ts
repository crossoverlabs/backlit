/**
 * A chat with one agent. The node names the agent and, for a stored
 * conversation, its thread. A node without a thread is a new conversation:
 * the block mints the thread when the first message is sent.
 *
 * The node carries no messages. The block loads them from the chat route,
 * because a conversation streams and a view response does not.
 */
export type AgentChatNode = {
  kind: 'agent-chat'
  /** The agent the chat talks to. */
  agent: string
  /** The stored conversation, when there is one. */
  threadId?: string
}

/*
 * Adds the chat to the protocol's registry of blocks, the way the calendar
 * extension does. From here it stands wherever any block stands, and it is a
 * kind the renderer can be given a component for.
 */
declare module '@backlit/contract' {
  interface Blocks {
    'agent-chat': AgentChatNode
  }
}
