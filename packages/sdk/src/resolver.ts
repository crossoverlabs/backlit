/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Block } from '@backlit/contract'

import { RESOLVE, RESOLVE_FOR, TO_NODE } from './symbols.ts'
import type { Composable, Resolveable, ViewContext } from './types.ts'

/**
 * Tells a walked container from a converted leaf. The presence of `RESOLVE` is
 * the whole test: a builder that declares an authored slot implements it, and
 * one that holds data does not ([[0055]]).
 */
function isResolveable<Node extends Block>(node: Composable<Node>): node is Resolveable<Node> {
  return RESOLVE in node
}

/**
 * Resolves a content slot for a whole-view request: every child contributes its
 * node, containers are descended, leaves are converted. Children resolve
 * concurrently and the slot keeps its authored order.
 */
export async function resolveContent<Node extends Block>(
  nodes: Composable<Node>[],
  ctx: ViewContext
): Promise<Node[]> {
  return Promise.all(
    nodes.map((node) => (isResolveable(node) ? node[RESOLVE](ctx) : node[TO_NODE]()))
  )
}

/**
 * Resolves a content slot for a partial request: descend the containers looking
 * for one zone, and return it bare when it is found ([[0056]]).
 *
 * A leaf is skipped rather than converted — it holds no nodes, so it can hold no
 * zone, and nothing is built only to be discarded. At most one child can answer,
 * because two zones sharing an id in one view is an authoring error that throws
 * ([[0029]]); `undefined` means the target is not below any of these nodes.
 */
export async function resolveContentFor(
  nodes: Composable[],
  ctx: ViewContext,
  zoneId: string
): Promise<Block | undefined> {
  const found = await Promise.all(
    nodes.filter(isResolveable).map((node) => node[RESOLVE_FOR](ctx, zoneId))
  )

  return found.find((node) => node !== undefined)
}
