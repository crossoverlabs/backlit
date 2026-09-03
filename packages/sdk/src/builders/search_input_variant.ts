/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { SearchInputVariant as SearchInputVariantNode } from '@backlit/contract'

import { toActionNodes } from '../utils.ts'
import { TO_NODE, VALUE_FOR } from '../symbols.ts'
import type { VisitTarget } from './visit_target.ts'
import { LookupTarget, toSelectedOption } from './lookup_target.ts'
import type { LookupDefinition } from '../lookup_definition.ts'
import type { RequestContext } from '../request_context.ts'
import type {
  ExtractFieldNames,
  ExtractFieldByName,
  FieldBuilderContract,
  ExtractFieldValue,
  GetLookupArgsFor,
  Linkable,
  Nodeable,
  ParamNames,
  ReportDefect,
} from '../types.ts'

/**
 * An input that searches a lookup ([[0099]], [[0154]]), as authored —
 * minted by `lookupVia` and accepted by the kinds whose input variants
 * declare they take one. The picker sends the typed text, its rows render
 * every field the lookup declares, and taking a record writes its `value`
 * field; `label` is the field the closed input shows for it.
 *
 * It is a class rather than a shape so a hand-written object does not
 * typecheck — the factory is where `value` and `label` are checked against
 * the lookup's declared fields, and a gate that can be walked around is not
 * a gate. `Value` is what taking a record writes into the input: the
 * `value` field's own declared value. The field carrying this variant
 * claims it, and the form's binding holds the claim against the action's
 * input.
 */
export class SearchInputVariant<Value = unknown> implements Nodeable<SearchInputVariantNode> {
  /** Where to ask and what to send. */
  readonly target: LookupTarget

  /** The lookup field whose value the input writes. */
  #value: string

  /** The lookup field the closed input shows. */
  #label: string

  /** Where the picker offers to make the record it cannot find, when it does. */
  #create: VisitTarget<Linkable, never> | undefined

  /*
   * Puts the claim on the instance so two variants differ by what taking a
   * record writes. Without it a variant whose value is an id would fit a
   * field whose action wants an object. Never read, never assigned.
   */
  declare private readonly __value?: Value

  constructor(
    target: LookupTarget,
    value: string,
    label: string,
    create?: VisitTarget<Linkable, never>
  ) {
    this.target = target
    this.#value = value
    this.#label = label
    this.#create = create
  }

  [TO_NODE](ctx: RequestContext): SearchInputVariantNode {
    const [create] = this.#create === undefined ? [] : toActionNodes([this.#create], ctx)

    return {
      kind: 'search',
      lookup: this.target[TO_NODE](),
      value: this.#value,
      label: this.#label,
      ...(create !== undefined && { create }),
    }
  }

  /** Converts one initial value to what the picker holds ([[0099]]). */
  [VALUE_FOR](value: unknown, node: SearchInputVariantNode, report: ReportDefect): unknown {
    return toSelectedOption(value, node, report)
  }
}

/**
 * Makes a search input variant: a picker over a lookup ([[0099]], [[0154]]).
 * `value` and `label` are checked against the fields the lookup's resolver
 * declares. The `value` field's value is what taking a record writes into
 * the input — a scalar, always, because that is what a store holds. The
 * picker's rows render every field the lookup declares.
 *
 * A function is taken as readily as the definition, for the import-cycle
 * case; the thunk is read at emit either way. The args tuple must match the
 * lookup's declared params in length and order; a lookup with no params
 * takes none. A field builder arg is read on the client as the value of the
 * field with that name on the same record as the input; a literal is sent
 * as it is.
 *
 * ```ts
 * lookupVia(customersLookup, { value: 'id', label: 'name' })
 * lookupVia(subCategoriesLookup, [category], { value: 'id', label: 'name' })
 * lookupVia(() => categoriesLookup, { value: 'id', label: 'name', create: newCategory })
 * ```
 */
export function lookupVia<
  Fields extends readonly FieldBuilderContract<string>[],
  Params extends ParamNames,
  Value extends ExtractFieldNames<Fields>,
>(
  source:
    | LookupDefinition<string, string, Fields, Params>
    | (() => LookupDefinition<string, string, Fields, Params>),
  // The args are required exactly when the lookup declares params: a
  // param-less lookup is a complete address and takes none, and a lookup
  // with params asked without them is an address that can never resolve.
  ...rest: Params extends readonly []
    ? [
        options: {
          value: Value
          label: ExtractFieldNames<Fields>
          /**
           * Where the picker offers to make the record it cannot find: one
           * complete visit target, every member authored as a value —
           * `visitTo(categoryCreate, [], { text: 'New category', mode: 'modal' })`
           * — ordinarily opening a create view in a dialog over the form.
           */
          create?: VisitTarget<Linkable, never>
        },
      ]
    : [
        args: GetLookupArgsFor<Params>,
        options: {
          value: Value
          label: ExtractFieldNames<Fields>
          create?: VisitTarget<Linkable, never>
        },
      ]
): SearchInputVariant<ExtractFieldValue<ExtractFieldByName<Fields, Value>>> {
  const read = typeof source === 'function' ? source : () => source
  const [args, options] = rest.length === 2 ? rest : [[], rest[0]]

  return new SearchInputVariant(
    new LookupTarget(read, args),
    options.value,
    options.label,
    options.create
  )
}
