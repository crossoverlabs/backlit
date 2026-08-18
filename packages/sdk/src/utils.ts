/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Block, FiltersNode, LinkTarget as LinkTargetNode, ZoneNode } from '@backlit/contract'

import type { RequestContext } from './request_context.ts'
import { KEYWORD, RESOLVE, RESOLVE_FOR, TO_NODE, VALUE_FOR } from './symbols.ts'
import type { FilterBar } from './filter_bar.ts'
import type { LinkTarget } from './builders/link_target.ts'
import { warnOnDefect } from './defect_reporters.ts'
import type {
  Linkable,
  Nodeable,
  Producer,
  ReportDefect,
  Resolvable,
  StateAtomContract,
  StateBinding,
} from './types.ts'

/**
 * Turns producers into their nodes. A producer with slots is resolved, one
 * without slots becomes its node at once. They all run together, and the order they were
 * written in is kept.
 *
 * Whether a zone can come back is decided by what goes in, and the two
 * signatures are how that is said:
 *
 * - Hand it producers that cannot be zones and you get plain nodes. This is the
 *   signature a zone's own slot uses, because zones cannot be nested and the
 *   contract types `ZoneNode.slots.content` as `Block[]`.
 * - Hand it any producer and a `ZoneNode` may come back, since a slot takes a
 *   zone anywhere it takes one of its own nodes.
 *
 * The zone-free signature has to stay first. A list with no zones in it fits
 * both, so whichever is written first is the one it gets, and putting the wider
 * one on top would quietly hand a zone's slot a type the contract refuses.
 */
export function toNodes<Node extends Block>(
  producers: (Nodeable<Node> | Resolvable<Node>)[],
  ctx: RequestContext<'view' | 'zone'>
): Promise<Node[]>
export function toNodes<Node extends Block>(
  producers: Producer<Node>[],
  ctx: RequestContext<'view' | 'zone'>
): Promise<(Node | ZoneNode)[]>
export async function toNodes(
  producers: Producer<Block>[],
  ctx: RequestContext<'view' | 'zone'>
): Promise<(Block | ZoneNode)[]> {
  return Promise.all(
    producers.map((producer) => {
      return RESOLVE in producer ? producer[RESOLVE](ctx) : producer[TO_NODE](ctx)
    })
  )
}

/**
 * Finds the zone carrying this id somewhere under these producers and returns
 * its node. Only that zone runs — nothing else is built.
 *
 * A producer without slots is skipped rather than built. It holds no other
 * producers, so it cannot hold a zone, and nothing is built only to be thrown
 * away. Every zone that is reached registers its id even when it is skipped, so
 * two zones sharing an id throw on a partial request and not only on a full one.
 *
 * `undefined` means no zone under these producers carries that id.
 */
export async function toZoneNode(
  nodes: Producer[],
  ctx: RequestContext<'view' | 'zone'>,
  zoneId: string
): Promise<ZoneNode | undefined> {
  const matchingZones = await Promise.all(
    nodes.filter((node) => RESOLVE in node).map((node) => node[RESOLVE_FOR](ctx, zoneId))
  )
  return matchingZones.find((node) => node !== undefined)
}

/**
 * Builds the complete target node for each action-bar entry, and is what a
 * panel or section runs for its `actions` member. The bar has no records, so
 * each entry is the address with its members merged in ([[0128]]). An entry
 * resolving with no text and no icon is reported and left off.
 */
export function toActionNodes(targets: LinkTarget<Linkable, never>[]): LinkTargetNode[] {
  const report: ReportDefect = (reason) => {
    warnOnDefect({ reason })
    return undefined
  }

  return targets
    .map((target) => {
      const node = target[TO_NODE]()
      const value = target[VALUE_FOR](undefined as never, node, report, { requireLabel: true })
      return value === undefined ? undefined : { ...node, ...value }
    })
    .filter((entry): entry is LinkTargetNode => entry !== undefined)
}

/**
 * The block every state control's node carries ([[0141]]): the address the
 * client writes to and refreshes through, and the atom's identity — its
 * keyword and its result flags ([[0126]]). The binding supplies what only
 * the owner knows — the atom and its scope ([[0123]]) — and the context
 * supplies the address, the same way a zone writes its own: resource, view,
 * and args at resolve time.
 */
export function toStateAddress(binding: StateBinding<StateAtomContract>, ctx: RequestContext) {
  return {
    resource: ctx.resource,
    view: ctx.name,
    ...(ctx.args.length > 0 && { args: ctx.args }),
    ...(binding.zone !== undefined && { zone: binding.zone }),
    keyword: binding.atom[KEYWORD],
    definesResult: binding.atom.definesResult,
    dependsOnResult: binding.atom.dependsOnResult,
  }
}

/**
 * Builds the filters node from a binding, and is what a panel or section runs
 * for its `filters` slot. The shared state address and identity come from
 * `toStateAddress`; the declared filters follow in render order.
 */
export function toFiltersNode(
  binding: StateBinding<FilterBar>,
  ctx: RequestContext<'view' | 'zone'>
): FiltersNode {
  return {
    kind: 'filters',
    ...toStateAddress(binding, ctx),
    filters: binding.atom.list().map((filter) => filter[TO_NODE](ctx)),
  } satisfies FiltersNode
}
