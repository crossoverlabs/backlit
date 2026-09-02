/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { OptionsInputVariant as OptionsInputVariantNode } from '@backlit/contract'

import { TO_NODE, VALUE_FOR } from '../symbols.ts'
import { LookupTarget, toSelectedOption } from './lookup_target.ts'
import type { LookupDefinition } from '../lookup_definition.ts'
import type {
  ExtractFieldNames,
  ExtractFieldByName,
  FieldBuilderContract,
  ExtractFieldValue,
  GetLookupArgsFor,
  Nodeable,
  ParamNames,
  ReportDefect,
} from '../types.ts'

/**
 * An input that lists every record a lookup answers with ([[0154]]), as
 * authored — minted by `optionsVia` and accepted by the kinds whose input
 * variants declare they take one. The list is asked with an empty search
 * query once its args are filled, and asked again when one of them
 * changes. Taking a record writes its `value` field; `label` is the field
 * the closed input shows for it.
 *
 * It is a class for the reason the search variant is: the factory is the
 * gate where `value` and `label` are checked against the lookup's declared
 * fields. `Value` is the `value` field's own declared value, which the
 * field carrying this variant claims.
 */
export class OptionsInputVariant<Value = unknown> implements Nodeable<OptionsInputVariantNode> {
  /** Where to ask and what to send. */
  readonly target: LookupTarget

  /** The lookup field whose value the input writes. */
  #value: string

  /** The lookup field the closed input shows. */
  #label: string

  /*
   * Puts the claim on the instance so two variants differ by what taking a
   * record writes. Never read, never assigned.
   */
  declare private readonly __value?: Value

  constructor(target: LookupTarget, value: string, label: string) {
    this.target = target
    this.#value = value
    this.#label = label
  }

  [TO_NODE](): OptionsInputVariantNode {
    return {
      kind: 'options',
      lookup: this.target[TO_NODE](),
      value: this.#value,
      label: this.#label,
    }
  }

  /** Converts one initial value to what the list holds ([[0099]]). */
  [VALUE_FOR](value: unknown, node: OptionsInputVariantNode, report: ReportDefect): unknown {
    return toSelectedOption(value, node, report)
  }
}

/**
 * Makes an options input variant: a closed list over a lookup ([[0154]]).
 * It reads as `lookupVia` does, without `create`: `value` and `label` are
 * checked against the lookup's declared fields, and the args tuple must
 * match the lookup's declared params in length and order.
 *
 * ```ts
 * optionsVia(statesLookup, [country], { value: 'code', label: 'name' })
 * optionsVia(currenciesLookup, { value: 'code', label: 'name' })
 * ```
 */
export function optionsVia<
  Fields extends readonly FieldBuilderContract<string>[],
  Params extends ParamNames,
  Value extends ExtractFieldNames<Fields>,
>(
  source:
    | LookupDefinition<string, string, Fields, Params>
    | (() => LookupDefinition<string, string, Fields, Params>),
  ...rest: Params extends readonly []
    ? [options: { value: Value; label: ExtractFieldNames<Fields> }]
    : [args: GetLookupArgsFor<Params>, options: { value: Value; label: ExtractFieldNames<Fields> }]
): OptionsInputVariant<ExtractFieldValue<ExtractFieldByName<Fields, Value>>> {
  const read = typeof source === 'function' ? source : () => source
  const [args, options] = rest.length === 2 ? rest : [[], rest[0]]

  return new OptionsInputVariant(new LookupTarget(read, args), options.value, options.label)
}
