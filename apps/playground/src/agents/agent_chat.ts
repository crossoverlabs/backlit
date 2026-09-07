import type { ManifestExtension } from '@backlit/contract'
import { TO_NODE } from '@backlit/sdk/symbols'
import type { Nodeable } from '@backlit/sdk/types'

import type { AgentChatNode } from './types.ts'

export * from './types.ts'

/** Builds the chat node for one agent and, optionally, one stored thread. */
export class AgentChatBuilder implements Nodeable<AgentChatNode> {
  #agent: string
  #threadId: string | undefined

  constructor(agent: string, threadId?: string) {
    this.#agent = agent
    this.#threadId = threadId
  }

  [TO_NODE](): AgentChatNode {
    return {
      kind: 'agent-chat',
      agent: this.#agent,
      ...(this.#threadId !== undefined && { threadId: this.#threadId }),
    }
  }
}

/** Defines a chat with an agent. Without a thread id it is a new conversation. */
export function agentChat(agent: string, threadId?: string): AgentChatBuilder {
  return new AgentChatBuilder(agent, threadId)
}

/**
 * Installs the chat block on the server. There is nothing to install: the
 * name and version travel to the client in the manifest, and the client
 * checks that its half is present ([[0076]]).
 */
export default function agentChatExtension(): ManifestExtension {
  return { name: 'agent-chat', version: '0.0.0' }
}
