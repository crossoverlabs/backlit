/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ConditionOperand, LookupTarget as LookupTargetNode } from '@backlit/contract'

import { FIELD_NAME, TO_NODE } from '../symbols.ts'
import type { LookupDefinition } from '../lookup_definition.ts'
import type {
  FieldBuilderContract,
  GetLookupArgsFor,
  Nodeable,
  ParamNames,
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
 * Converts one initial value to what a lookup input holds ([[0099]]). A
 * scalar is already the stored value and a selected-option pair is already
 * the wire value; both pass as they are. A fetched record becomes the pair:
 * its `value` field, labelled by its `label` field — the same line the
 * picker writes when a record is taken. Both variants convert this way.
 */
export function toSelectedOption(
  value: unknown,
  read: { value: string; label: string },
  report: ReportDefect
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
  if (!Object.hasOwn(record, read.value)) {
    return report(`related record is missing "${read.value}", the lookup's value field`)
  }

  return {
    value: record[read.value],
    label: String(record[read.label] ?? ''),
  }
}

/**
 * Where a lookup input asks, as authored ([[0099]], [[0154]]): the lookup
 * and the args for its params. The variants that hold one — search and
 * options — say what the control reads from the answer; the target only
 * knows where to ask and what to send.
 *
 * The thunk is read at emit rather than where the field was declared — two
 * resources pointing at each other are an import cycle, and by the time a
 * node is built both modules have finished evaluating.
 */
export class LookupTarget implements Nodeable<LookupTargetNode> {
  /** The lookup this input asks, read at emit. */
  #source: () => LookupDefinition<
    string,
    string,
    readonly FieldBuilderContract<string>[],
    ParamNames
  >

  /** The args for the lookup's params, in param order. */
  #args: GetLookupArgsFor<ParamNames>

  constructor(
    source: () => LookupDefinition<
      string,
      string,
      readonly FieldBuilderContract<string>[],
      ParamNames
    >,
    args: GetLookupArgsFor<ParamNames>
  ) {
    this.#source = source
    this.#args = args
  }

  /**
   * Builds the wire target. A field builder arg becomes its name as a path;
   * a literal becomes a value — the condition operand shape ([[0149]]).
   */
  [TO_NODE](): LookupTargetNode {
    const source = this.#source()
    const args: ConditionOperand[] = this.#args.map((arg) =>
      typeof arg === 'object' ? { path: arg[FIELD_NAME] } : { value: arg }
    )

    return {
      kind: 'lookup',
      resource: source.resource,
      name: source.name,
      ...(args.length > 0 && { args }),
    }
  }
}
