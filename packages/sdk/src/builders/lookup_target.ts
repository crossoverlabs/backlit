/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { LookupTarget as LookupTargetNode } from '@backlit/contract'

import { toActionNodes } from '../utils.ts'
import { TO_NODE, VALUE_FOR } from '../symbols.ts'
import type { LinkTarget } from './link_target.ts'
import type { LookupDefinition } from '../lookup_definition.ts'
import type {
  ExtractFieldNames,
  ExtractFieldByName,
  FieldBuilderContract,
  ExtractFieldValue,
  Linkable,
  Nodeable,
  ReportDefect,
} from '../types.ts'

/** Whether a value is already the selected-option pair used on the wire. */
function isSelectedOption(value: unknown): value is { value: unknown; label: unknown } {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.keys(value).length === 2 &&
    'value' in value &&
    'label' in value
  )
}

/**
 * How a relationship input uses a lookup, as authored — minted by `lookupVia`
 * and accepted by the kinds whose variants declare they take one. Like every
 * builder without slots it emits its node through `TO_NODE`.
 *
 * It is a class rather than a shape so a hand-written object does not
 * typecheck — the factory is where `identity` is checked against the lookup's
 * declared fields, and a gate that can be walked around is not a gate.
 * `Value` is what taking a record writes into the input: the identity field's
 * own declared value. The field carrying this variant claims it, and the
 * form's binding holds the claim against the action's input.
 */
export class LookupTarget<Value = unknown> implements Nodeable<LookupTargetNode> {
  /** The lookup this input asks, read at emit. */
  #source: () => LookupDefinition<string, string, readonly FieldBuilderContract<string>[]>

  /** The field whose value denotes a taken record — what the input holds. */
  #identity: string

  /** Where the picker offers to make the record it cannot find, when it does. */
  #create: LinkTarget<Linkable, never> | undefined

  /*
   * Puts the claim on the instance so two targets differ by what taking a
   * record writes. Without it a target whose identity is an id would fit a
   * field whose action wants an object. Never read, never assigned.
   */
  declare private readonly __value?: Value

  constructor(
    source: () => LookupDefinition<string, string, readonly FieldBuilderContract<string>[]>,
    identity: string,
    create?: LinkTarget<Linkable, never>
  ) {
    this.#source = source
    this.#identity = identity
    this.#create = create
  }

  /**
   * Builds the wire target. The thunk is read here, at emit, rather than
   * where the field was declared — two resources pointing at each other are
   * an import cycle, and by the time a node is built both modules have
   * finished evaluating.
   */
  [TO_NODE](): LookupTargetNode {
    const source = this.#source()
    const [create] = this.#create === undefined ? [] : toActionNodes([this.#create])

    return {
      kind: 'lookup',
      resource: source.resource,
      name: source.name,
      identity: this.#identity,
      ...(create !== undefined && { create }),
    }
  }

  /**
   * Converts one initial value to what the input holds ([[0099]]). A scalar
   * is already the stored value and a selected-option pair is already the
   * wire value; both pass as they are. A fetched record becomes the pair:
   * its identity value, labelled by the caller's `labelKey` — the same line
   * the picker writes when a record is taken.
   */
  [VALUE_FOR](
    value: unknown,
    node: LookupTargetNode,
    report: ReportDefect,
    options: { labelKey?: string } = {}
  ): unknown {
    if (typeof value === 'string' || typeof value === 'number') {
      return value
    }

    if (isSelectedOption(value)) {
      return value
    }

    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      return report(`expected a related record or its stored value, got ${typeof value}`)
    }

    const record = value as Record<string, unknown>
    if (!Object.hasOwn(record, node.identity)) {
      return report(`related record is missing "${node.identity}", the lookup's identity`)
    }

    return {
      value: record[node.identity],
      label: String(record[options.labelKey ?? ''] ?? ''),
    }
  }
}

/**
 * Makes a lookup target for a relationship input's variant: which lookup to
 * ask, and the one field whose value denotes a taken record ([[0099]]).
 *
 * `identity` is checked against the fields the lookup's resolver declares.
 * Its value is what taking a record writes into the input — a scalar,
 * always, because that is what a store holds for a relationship. The
 * picker's rows render every field the lookup declares, so nothing else is
 * narrowed here.
 *
 * A function is taken as readily as the definition, for the import-cycle
 * case; the thunk is read at emit either way.
 *
 * ```ts
 * fields.ref('customer', () => customers, {
 *   display: 'name',
 *   inputVariant: lookupVia(customersLookup, { identity: 'id' }),
 * })
 * ```
 */
export function lookupVia<
  Fields extends readonly FieldBuilderContract<string>[],
  Identity extends ExtractFieldNames<Fields>,
>(
  source:
    LookupDefinition<string, string, Fields> | (() => LookupDefinition<string, string, Fields>),
  options: {
    identity: Identity
    /**
     * Where the picker offers to make the record it cannot find: one
     * complete link target, every member authored as a value —
     * `linkTo(categoryCreate, [], { text: 'New category', mode: 'modal' })`
     * — ordinarily opening a create view in a dialog over the form.
     */
    create?: LinkTarget<Linkable, never>
  }
): LookupTarget<ExtractFieldValue<ExtractFieldByName<Fields, Identity>>> {
  const read = typeof source === 'function' ? source : () => source
  return new LookupTarget(read, options.identity, options.create)
}
