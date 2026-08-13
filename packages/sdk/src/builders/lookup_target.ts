/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { LookupTarget as LookupTargetNode } from '@backlit/contract'

import { TO_NODE } from '../symbols.ts'
import type { LookupDefinition } from '../lookup_definition.ts'
import type {
  ExtractFieldNames,
  ExtractFieldByName,
  FieldBuilderContract,
  ExtractFieldValue,
  Nodeable,
} from '../types.ts'

/**
 * How one input uses a lookup, as authored — minted by `lookupVia` and
 * accepted by the kinds whose hints declare they take one. Like every builder
 * without slots it emits its node through `TO_NODE`.
 *
 * It is a class rather than a shape so a hand-written object does not
 * typecheck — the factory is where display, pick and fill are checked against
 * the lookup's declared fields, and a gate that can be walked around is not a
 * gate. `Value` is what taking a record writes into the input, composed from
 * the picked fields' own declared values; the field carrying this hint claims
 * it, and the form's binding holds the claim against the action's input.
 */
export class LookupTarget<Value = unknown> implements Nodeable<LookupTargetNode> {
  /** The lookup this input asks, read at emit. */
  #source: () => LookupDefinition<string, string, readonly FieldBuilderContract<string>[]>

  /** The fields a record shows in the picker, in order. */
  #display: readonly string[]

  /** The one field whose value taking a record writes into the input. */
  #pick: string

  /** The sibling writes: record key to input name, set as typing there would. */
  #fill: Partial<Record<string, string>> | undefined

  /*
   * Puts the claim on the instance so two targets differ by what taking a
   * record writes. Without it a target picking an id would fit a field whose
   * action wants an object. Never read, never assigned.
   */
  declare private readonly __value?: Value

  constructor(
    source: () => LookupDefinition<string, string, readonly FieldBuilderContract<string>[]>,
    display: readonly string[],
    pick: string,
    fill?: Partial<Record<string, string>>
  ) {
    this.#source = source
    this.#display = display
    this.#pick = pick
    this.#fill = fill
  }

  /**
   * Builds the wire target. The thunk is read here, at emit, rather than
   * where the field was declared — two resources pointing at each other are
   * an import cycle, and by the time a node is built both modules have
   * finished evaluating.
   */
  [TO_NODE](): LookupTargetNode {
    const source = this.#source()

    return {
      kind: 'lookup',
      resource: source.resource,
      name: source.name,
      display: [...this.#display],
      pick: this.#pick,
      ...(this.#fill !== undefined ? { fill: { ...(this.#fill as Record<string, string>) } } : {}),
    }
  }
}

/**
 * Makes a lookup target for an input's hints: which lookup to ask, and how
 * this one input uses what comes back ([[0099]]). Global vocabulary, accepted
 * where a kind says it is — a ref edited through a picker, a text input
 * offering records as the user types.
 *
 * Every name is checked against the fields the lookup's resolver declares.
 * `display` names the fields a record shows, in order. `pick` names the one
 * field whose value taking a record writes into the input — a scalar,
 * always, because that is what a store holds for a relation; several values
 * off the taken record is what `fill` is for. `fill` lands the same choice
 * on sibling inputs: record key to input name, each set the way typing
 * there would.
 *
 * A function is taken as readily as the definition, for the import-cycle
 * case; the thunk is read at emit either way.
 *
 * ```ts
 * fields.ref('customer', { to: () => customers, displayKey: 'name' })
 *   .setInputHint(lookupVia(customersLookup, {
 *     display: ['avatar', 'name'],
 *     pick: 'id',
 *   }))
 * ```
 */
export function lookupVia<
  Fields extends readonly FieldBuilderContract<string>[],
  Pick extends ExtractFieldNames<Fields>,
>(
  source:
    LookupDefinition<string, string, Fields> | (() => LookupDefinition<string, string, Fields>),
  options: {
    display: readonly ExtractFieldNames<Fields>[]
    pick: Pick
    fill?: Partial<Record<ExtractFieldNames<Fields>, string>>
  }
): LookupTarget<ExtractFieldValue<ExtractFieldByName<Fields, Pick>>> {
  const read = typeof source === 'function' ? source : () => source
  return new LookupTarget(read, options.display, options.pick, options.fill)
}
