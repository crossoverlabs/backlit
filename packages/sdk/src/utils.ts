/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Block, FiltersNode, LookupTarget, RefField, ZoneNode } from '@backlit/contract'

import type { RequestContext } from './request_context.ts'
import { RESOLVE, RESOLVE_FOR, TO_NODE } from './symbols.ts'
import type {
  DefectReporter,
  FilterBuilderContract,
  FiltersBinding,
  Nodeable,
  Producer,
  ReportDefect,
  Resolvable,
} from './types.ts'

/**
 * Reports defects to the console without interrupting the render. This is the
 * safe default for the request path: a broken value must never take the block
 * down. Swap it via `onDefect` to throw in development or collect for a report.
 */
export const warnOnDefect: DefectReporter = (defect) => {
  const where = defect.index === undefined ? '' : ` at row ${defect.index}`
  console.warn(`[backlit] field "${defect.field}"${where}: ${defect.reason}`)
}

/**
 * Remaps one initial value of a ref edited through a picker into a selected
 * option — the `{ value, label }` split a native select's option has always
 * carried ([[0099]]). What the pick writes becomes the value; the display
 * key's text becomes the label.
 */
function remapSelectedOption(
  value: unknown,
  field: RefField,
  hint: LookupTarget,
  report: ReportDefect
): unknown {
  if (value === null || value === undefined) {
    return null
  }

  // The store's own value: what the pick once wrote, back from the database.
  // It seeds the control as it is; there is no display line to offer and the
  // picker shows the bare value until the person picks again.
  if (typeof value === 'string' || typeof value === 'number') {
    return value
  }

  if (typeof value !== 'object' || Array.isArray(value)) {
    return report(`expected the related record or its stored value, got ${typeof value}`)
  }

  const record = value as Record<string, unknown>

  // Already a pair — the author split it themselves; nothing to add.
  if ('value' in record && 'label' in record && Object.keys(record).length === 2) {
    return record
  }

  if (!(hint.pick in record)) {
    return report(`related record is missing "${hint.pick}", the lookup's pick`)
  }

  return {
    value: record[hint.pick],
    label: String(record[field.displayKey] ?? ''),
  }
}

/**
 * Remaps the whole initial value of a looked-up ref, one or many by the
 * field's cardinality. Members of a set are judged one by one, and one bad
 * member refuses the set, the same rule every relation follows.
 */
export function remapLookedUpRef(
  value: unknown,
  field: RefField,
  hint: LookupTarget,
  report: ReportDefect
): unknown {
  if (value === null || value === undefined) {
    return null
  }

  if (field.cardinality === 'many') {
    if (!Array.isArray(value)) {
      return report(`expected an array of related records, got ${typeof value}`)
    }

    const members: unknown[] = []

    for (const member of value) {
      const remapped = remapSelectedOption(member, field, hint, report)
      if (remapped === undefined) {
        return undefined
      }
      members.push(remapped)
    }

    return members
  }

  return remapSelectedOption(value, field, hint, report)
}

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
      return RESOLVE in producer ? producer[RESOLVE](ctx) : producer[TO_NODE]()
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
 * Builds the filters node from a binding, and is what a panel or section runs
 * for its `filters` slot. The binding supplies what only the owner knows —
 * the bar and the namespace — and the context supplies the address, the same
 * way a zone writes its own: resource, view, and args at resolve time.
 */
export function toFiltersNode(
  binding: FiltersBinding<readonly FilterBuilderContract<string>[]>,
  ctx: RequestContext<'view' | 'zone'>
): FiltersNode {
  return {
    kind: 'filters',
    resource: ctx.resource,
    view: ctx.name,
    ...(ctx.args.length > 0 && { args: ctx.args }),
    ...(binding.zone !== undefined && { zone: binding.zone }),
    filters: binding.bar.list().map((filter) => filter[TO_NODE]()),
  } satisfies FiltersNode
}
