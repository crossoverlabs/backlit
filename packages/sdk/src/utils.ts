/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  ActionTargetValue,
  Block,
  Field,
  FiltersNode,
  Target,
  TargetDefinition,
  TargetValue,
  VisitTarget as VisitTargetNode,
  ZoneNode,
} from '@backlit/contract'

import type { RequestContext } from './request_context.ts'
import { KEYWORD, RESOLVE, RESOLVE_FOR, TO_NODE, VALUE_FOR } from './symbols.ts'
import type { FilterBar } from './filter_bar.ts'
import { warnOnDefect } from './defect_reporters.ts'
import type { VisitTarget } from './builders/visit_target.ts'
import { E_LOOKUP_ARG_WITHOUT_FIELD } from './errors.ts'
import type {
  Nodeable,
  Linkable,
  Producer,
  RecordLike,
  ReportDefect,
  Resolvable,
  StateAtomContract,
  StateBinding,
  TargetBuilderContract,
} from './types.ts'

/**
 * Reads one named value from a record.
 *
 * A record is any object, a class instance included, so it carries no index
 * signature. The read is by the field's name, and the name comes from a
 * declaration, never from the record. This is the one place that states the
 * rule, thus a change of how a value is read has one place to happen.
 */
export function readRecordValue(record: RecordLike, name: string): unknown {
  return (record as Record<string, unknown>)[name]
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
export function toActionNodes(
  targets: VisitTarget<Linkable, never>[],
  ctx: RequestContext
): VisitTargetNode[]
export function toActionNodes(
  targets: TargetBuilderContract<never>[],
  ctx: RequestContext
): Target[]
export function toActionNodes(
  targets: TargetBuilderContract<never>[],
  ctx: RequestContext
): Target[] {
  const onDefect = warnOnDefect
  const report: ReportDefect = (reason) => {
    onDefect({ reason })
    return undefined
  }

  return targets
    .map((target) => {
      let targetNode: TargetDefinition | undefined
      const node = () => (targetNode ??= target[TO_NODE](ctx))
      const value = target[VALUE_FOR](undefined as never, report, {
        ctx,
        onDefect,
        requireLabel: true,
      })
      return value === undefined ? undefined : completeTarget(node, value)
    })
    .filter((entry): entry is Target => entry !== undefined)
}

/**
 * Merges one stable target definition with its placement-specific members.
 * An action bar and an item list both carry complete targets, so both join
 * the halves here. The node is taken lazily: a disabled action carries no
 * form, so its node is never built.
 */
export function completeTarget(node: () => TargetDefinition, value: TargetValue): Target {
  const actionValue = value as ActionTargetValue
  if (actionValue.disabled === true) {
    return {
      kind: 'action',
      ...(actionValue.text !== undefined && { text: actionValue.text }),
      ...(actionValue.icon !== undefined && { icon: actionValue.icon }),
      ...(actionValue.tooltip !== undefined && { tooltip: actionValue.tooltip }),
      disabled: true,
    }
  }

  const definition = node()
  if (definition.kind !== 'action') {
    return { ...definition, ...value } as Target
  }

  const { form: formValue, ...members } = actionValue

  return {
    ...definition,
    ...members,
    form: {
      kind: 'form',
      target: {
        ...definition.form.target,
        ...formValue?.target,
      },
      ...(definition.form.initial !== undefined && { initial: definition.form.initial }),
      ...(definition.form.submit !== undefined && { submit: definition.form.submit }),
      ...(definition.form.clear !== undefined && { clear: definition.form.clear }),
      slots: definition.form.slots,
      ...(formValue?.initial !== undefined && { initial: formValue.initial }),
      ...(formValue?.submit !== undefined && { submit: formValue.submit }),
    },
  }
}

/**
 * Checks the lookup args of the fields one record scope emitted ([[0154]]):
 * the form at the top, a group, or a repeater row. A path arg is read on the
 * client from a control on the same record, so each must name a field the
 * scope holds — `has` answers for the scope. A field with no lookup variant,
 * or with a variant that takes no args, has nothing to check. Throws
 * `E_LOOKUP_ARG_WITHOUT_FIELD` for the first arg that names no field.
 */
export function assertLookupArgs(fields: Field[], has: (name: string) => boolean): void {
  for (const field of fields) {
    const variant = 'inputVariant' in field ? field.inputVariant : undefined
    if (typeof variant !== 'object' || variant === null || !('lookup' in variant)) {
      continue
    }

    for (const arg of variant.lookup.args ?? []) {
      if ('path' in arg && !has(arg.path)) {
        throw new E_LOOKUP_ARG_WITHOUT_FIELD([arg.path, field.name])
      }
    }
  }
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

/**
 * Builds the JSON Schema for an agent tool's input: one required string for
 * each key, then the fields of a payload schema when there is one, and no
 * other key allowed, so a model that invents a property is told so before
 * anything runs. A view passes its params. A lookup passes its params and a
 * `query`. An action passes its params and its own schema as JSON Schema,
 * so the model sees the payload fields with their types and constraints.
 */
export function toAgentInputSchema(
  keys: { name: string; description: string }[],
  payload?: Record<string, unknown>
): Record<string, unknown> {
  const payloadProperties = (payload?.properties as Record<string, unknown> | undefined) ?? {}
  const payloadRequired = (payload?.required as string[] | undefined) ?? []

  return {
    type: 'object',
    properties: {
      ...Object.fromEntries(
        keys.map((key) => [key.name, { type: 'string', description: key.description }])
      ),
      ...payloadProperties,
    },
    required: [...keys.map((key) => key.name), ...payloadRequired],
    additionalProperties: false,
  }
}

/** The input keys for a definition's params, one for each, in address order. */
export function toAgentParamKeys(
  params: readonly string[]
): { name: string; description: string }[] {
  return params.map((name) => ({ name, description: `The "${name}" of the record.` }))
}
