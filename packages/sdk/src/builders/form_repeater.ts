/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Condition, Field, FieldRole, FormRepeaterNode } from '@backlit/contract'

import type { ConditionBuilder } from './condition.ts'
import { assertLookupArgs } from '../utils.ts'
import { GroupFieldBuilder } from './fields/group.ts'
import type { RequestContext } from '../request_context.ts'
import { FIELD_FOR, FIELD_NAME, TO_NODE } from '../symbols.ts'
import type {
  ExtractFieldNames,
  FieldBuilderContract,
  GetFieldRoleSelectionsFor,
  Nodeable,
} from '../types.ts'

/**
 * Builds the form-repeater node: one run of fields repeated once per row,
 * submitting as an array of objects at the repeater's key ([[0147]]).
 *
 * It has no factory of its own — it is created through `form.repeater()`,
 * which checks the key against the action's input and the row fields against
 * the array's element type, the same binding `form.fields()` runs one level
 * down. The row fields arrive with the key, since a row is one run of fields
 * and nothing else: the callback form hands the author the row's condition
 * composer, so a field in the row can read the row it is in.
 *
 * Everything after the fields is configuration: peers and roles as on a field
 * block, the wording of the add and remove controls, the row title, and the
 * limits the client enforces. The row count is never authored — it comes from
 * the initial values, or from `min` when they hold none.
 */
export class FormRepeaterBuilder<
  Fields extends readonly FieldBuilderContract<string>[] = readonly FieldBuilderContract<string>[],
> implements Nodeable<FormRepeaterNode> {
  /** The key the rows submit under. */
  #name: string

  /** The row template, in the order the fields are drawn. */
  #fields: FieldBuilderContract<ExtractFieldNames<Fields>>[]

  /** Sets of field names that sit side by side within a row. */
  #peers: ExtractFieldNames<Fields>[][] = []

  /** The role selected for each field that does not use the input role. */
  #roles: Partial<Record<string, FieldRole>> = {}

  /** The condition that reveals the complete repeater. */
  #reveal: Nodeable<Condition> | undefined

  #add: FormRepeaterNode['add']

  #remove: FormRepeaterNode['remove']

  #rowTitle: string | undefined

  #limits: FormRepeaterNode['limits']

  /** Reports the row fields to the form, which remaps each initial row through them. */
  #onRows:
    | ((
        name: string,
        fields: { builder: FieldBuilderContract<string, unknown, never>; node: Field }[],
        roles: Partial<Record<string, FieldRole>>
      ) => void)
    | undefined

  constructor(
    name: string,
    fields: FieldBuilderContract<ExtractFieldNames<Fields>>[],
    onRows?: (
      name: string,
      fields: { builder: FieldBuilderContract<string, unknown, never>; node: Field }[],
      roles: Partial<Record<string, FieldRole>>
    ) => void
  ) {
    this.#name = name
    this.#fields = fields
    this.#onRows = onRows
  }

  /** The key the rows submit under. */
  get [FIELD_NAME](): string {
    return this.#name
  }

  /**
   * Finds one row field builder by its path inside a row — `quantity`, or
   * `item.sku` through a group. The row index is not part of the path: every
   * row is the same template.
   */
  [FIELD_FOR](path: string): FieldBuilderContract<string, unknown, never> | undefined {
    const [name, ...rest] = path.split('.')
    const field = this.#fields.find((candidate) => candidate[FIELD_NAME] === name)

    if (field === undefined || rest.length === 0) {
      return field
    }

    return field instanceof GroupFieldBuilder ? field[FIELD_FOR](rest.join('.')) : undefined
  }

  /**
   * Says which row fields sit side by side, one set per argument, the same
   * statement a field block makes. It replaces the sets, so calling it twice
   * keeps only the second lot.
   */
  peers(...sets: ExtractFieldNames<Fields>[][]) {
    this.#peers = sets
    return this
  }

  /**
   * Selects roles for individual row fields. A field left out uses the input
   * role. This replaces all previous selections.
   */
  setRoles(roles: GetFieldRoleSelectionsFor<Fields>) {
    this.#roles = roles
    return this
  }

  /** Sets what the control that adds a row says. */
  setAddAction(options: { label: string }) {
    this.#add = options
    return this
  }

  /** Sets what the control that removes a row says. */
  setRemoveAction(options: { label: string }) {
    this.#remove = options
    return this
  }

  /** Sets what names a row — "Line", drawn as "Line 1", "Line 2". */
  setRowTitle(title: string) {
    this.#rowTitle = title
    return this
  }

  /**
   * Sets how many rows the person can hold. `min` rows open empty when the
   * initial values hold none; the controls stop at each end. The action's
   * schema still validates the count — these are client affordances.
   */
  setLimits(limits: { min?: number; max?: number }) {
    this.#limits = limits
    return this
  }

  /**
   * Sets the reveal condition, replacing the previous one. A repeater has no
   * enable condition: only a field can be disabled ([[0152]]).
   */
  revealWhen<Scope>(condition: ConditionBuilder<Scope>) {
    this.#reveal = condition
    return this
  }

  /**
   * Builds the repeater node and reports the row fields so the form remaps
   * each initial row through them. The row is the record scope for a lookup
   * arg ([[0154]]), so each arg must name a row field. Anything never set is
   * left off entirely.
   */
  [TO_NODE](ctx: RequestContext): FormRepeaterNode {
    const pairs = this.#fields.map((builder) => ({ builder, node: builder[TO_NODE](ctx) }))
    assertLookupArgs(
      pairs.map(({ node }) => node),
      (name) => this[FIELD_FOR](name) !== undefined
    )
    this.#onRows?.(this.#name, pairs, this.#roles)

    return {
      kind: 'form-repeater',
      name: this.#name,
      fields: pairs.map(({ node }) => node),
      ...(Object.keys(this.#roles).length > 0 && { roles: this.#roles }),
      ...(this.#peers.length > 0 && { peers: this.#peers }),
      ...(this.#add !== undefined && { add: this.#add }),
      ...(this.#remove !== undefined && { remove: this.#remove }),
      ...(this.#rowTitle !== undefined && { rowTitle: this.#rowTitle }),
      ...(this.#limits !== undefined && { limits: this.#limits }),
      ...(this.#reveal !== undefined && { reveal: this.#reveal[TO_NODE](ctx) }),
    } satisfies FormRepeaterNode
  }
}
