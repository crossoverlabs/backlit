/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { GroupNode, ZoneNode } from '@backlit/contract'

import { RESOLVE, RESOLVE_FOR } from '../symbols.ts'
import { toNodes, toZoneNode } from '../utils.ts'
import type { RequestContext } from '../request_context.ts'
import type { Producer, Resolvable } from '../types.ts'

/**
 * Builds a group: a set of blocks that belongs together and carries no chrome
 * or layout settings of its own.
 */
export class GroupBuilder implements Resolvable<GroupNode> {
  /** The blocks in the group, in the order they render. */
  #content: Producer[]

  /** Takes the blocks the group holds. */
  constructor(content: Producer[]) {
    this.#content = content
  }

  /** Builds the group node. */
  async [RESOLVE](ctx: RequestContext<'view' | 'zone'>): Promise<GroupNode> {
    return {
      kind: 'group',
      slots: {
        content: await toNodes(this.#content, ctx),
      },
    } satisfies GroupNode
  }

  /** Finds one zone below the group without building the group itself. */
  async [RESOLVE_FOR](
    ctx: RequestContext<'view' | 'zone'>,
    zoneId: string
  ): Promise<ZoneNode | undefined> {
    return toZoneNode(this.#content, ctx, zoneId)
  }
}

/** Defines a chrome-free group from the blocks it holds. */
export function group(content: Producer[]) {
  return new GroupBuilder(content)
}
