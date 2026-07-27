/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Block, ZoneNode } from '@backlit/contract'

import { RESOLVE, RESOLVE_FOR, TO_NODE } from './symbols.ts'
import type { ZoneBuilder } from './builders/zone.ts'
import type { ResolveContext } from './resolve_context.ts'
import type { Composable, Producible, Resolveable } from './types.ts'

/**
 * Anything the walk descends into rather than converts: a container, or a zone.
 * They share both walk methods, which is why the walk needs no third branch.
 */
type Walkable<Node extends Block> = Resolveable<Node> | ZoneBuilder<Node>

/**
 * Tells a walked node from a converted leaf. The presence of `RESOLVE` is the
 * whole test: a builder that declares a slot implements it, and one that holds
 * data does not ([[0055]]).
 */
function isWalkable<Node extends Block>(node: Composable<Node>): node is Walkable<Node> {
  return RESOLVE in node
}

/**
 * Resolves an authored slot for a whole-view request: every child contributes,
 * containers are descended, leaves are converted, zones produce. Children
 * resolve concurrently and the slot keeps its authored order.
 *
 * The return admits a `ZoneNode` because an authored slot does ([[0056]]) — a
 * boundary may stand wherever a member of the family may ([[0061]]).
 */
export async function resolveContent<Node extends Block>(
  nodes: Composable<Node>[],
  ctx: ResolveContext
): Promise<(Node | ZoneNode)[]> {
  return Promise.all(nodes.map((node) => (isWalkable(node) ? node[RESOLVE](ctx) : node[TO_NODE]())))
}

/**
 * Resolves a produced slot — a zone's own content. It takes `Producible` rather
 * than `Composable`, so a zone inside a zone is not expressible here, and the
 * return is free of boundaries as the contract's `ZoneNode.slots.content`
 * requires ([[0056]]).
 */
export async function resolveProduced<Node extends Block>(
  nodes: Producible<Node>[],
  ctx: ResolveContext
): Promise<Node[]> {
  return Promise.all(nodes.map((node) => (RESOLVE in node ? node[RESOLVE](ctx) : node[TO_NODE]())))
}

/**
 * Resolves an authored slot for a partial request: descend the containers
 * looking for one zone, and return it bare when it is found ([[0056]]).
 *
 * A leaf is skipped rather than converted — it holds no nodes, so it can hold no
 * zone, and nothing is built only to be discarded. Every zone met registers its
 * id even when it is skipped, so a duplicate throws on a partial request and not
 * only on a whole-view one; `undefined` means the target is not below any of
 * these nodes.
 */
export async function resolveContentFor(
  nodes: Composable[],
  ctx: ResolveContext,
  zoneId: string
): Promise<ZoneNode | undefined> {
  const found = await Promise.all(
    nodes.filter(isWalkable).map((node) => node[RESOLVE_FOR](ctx, zoneId))
  )

  return found.find((node) => node !== undefined)
}
