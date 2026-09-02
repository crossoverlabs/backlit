/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Condition, Field, FieldRole, FormFieldsNode } from '@backlit/contract'

import type { ConditionBuilder } from './condition.ts'
import type { RequestContext } from '../request_context.ts'
import { TO_NODE } from '../symbols.ts'
import type {
  ExtractFieldNames,
  FieldBuilderContract,
  GetFieldRoleSelectionsFor,
  Nodeable,
} from '../types.ts'

/**
 * Builds the form-fields node: a run of fields that submit flat, each value at
 * its own key.
 *
 * It has no factory of its own — it is created through `form.fields()`, which
 * is where its names are checked against the action's input ([[0083]]). The
 * names survive here as a type parameter, so everything keyed by field name
 * on this block only compiles with a name the block actually holds.
 *
 * It carries no chrome. A run of fields that wants a heading or a surface is
 * put in a panel or a section like anything else ([[0070]]) — the block says
 * only what submits, never how it is dressed.
 */
export class FormFieldsBuilder<
  Fields extends readonly FieldBuilderContract<string>[] = readonly FieldBuilderContract<string>[],
> implements Nodeable<FormFieldsNode> {
  /** The fields, in the order they are drawn. */
  #fields: FieldBuilderContract<ExtractFieldNames<Fields>>[]

  /** Sets of field names that sit side by side. */
  #peers: ExtractFieldNames<Fields>[][] = []

  /** The role selected for each field that does not use the input role. */
  #roles: Partial<Record<string, FieldRole>> = {}

  /** The condition that reveals this complete block. */
  #reveal: Nodeable<Condition> | undefined

  /** The condition copied to each field that has no enable condition of its own. */
  #enable: Nodeable<Condition> | undefined

  /** Reports the fields this block adds to the form tree. */
  #onFields:
    | ((
        fields: { builder: FieldBuilderContract<string, unknown, never>; node: Field }[],
        roles: Partial<Record<string, FieldRole>>
      ) => void)
    | undefined

  /**
   * Takes the fields this block holds and an optional field listener. There is
   * nothing to add later. A second run of fields is a second block.
   */
  constructor(
    fields: FieldBuilderContract<ExtractFieldNames<Fields>>[],
    onFields?: (
      fields: { builder: FieldBuilderContract<string, unknown, never>; node: Field }[],
      roles: Partial<Record<string, FieldRole>>
    ) => void
  ) {
    this.#fields = fields
    this.#onFields = onFields
  }

  /**
   * Says which fields sit side by side, one set per argument, the same statement
   * a datalist makes:
   *
   * ```ts
   * form.fields(...).peers(['firstname', 'lastname'], ['email', 'phone'])
   * ```
   *
   * Only names this block holds compile. A field left out of every set stands
   * on its own, which is the ordinary case, and how many peers share a line is
   * decided by whatever draws them.
   *
   * It replaces the sets, so calling it twice keeps only the second lot.
   */
  peers(...sets: ExtractFieldNames<Fields>[][]) {
    this.#peers = sets
    return this
  }

  /**
   * Selects roles for individual fields. A field left out uses the form's input
   * role. This replaces all previous selections.
   */
  setRoles(roles: GetFieldRoleSelectionsFor<Fields>) {
    this.#roles = roles
    return this
  }

  /** Sets the reveal condition, replacing the previous one. */
  revealWhen<Scope>(condition: ConditionBuilder<Scope>) {
    this.#reveal = condition
    return this
  }

  /**
   * Sets one enable condition for every field in this block, replacing the
   * previous one. Only a field can be disabled ([[0152]]), so the block does
   * not carry the condition: at emit it is copied to each field that has no
   * enable condition of its own. A field's own condition wins.
   */
  enableWhen<Scope>(condition: ConditionBuilder<Scope>) {
    this.#enable = condition
    return this
  }

  /**
   * Builds the form-fields node and reports each builder with its node. The
   * peers are left off entirely when none were declared.
   */
  [TO_NODE](ctx: RequestContext): FormFieldsNode {
    const enable = this.#enable?.[TO_NODE](ctx)
    const pairs = this.#fields.map((builder) => {
      const node = builder[TO_NODE](ctx)
      return {
        builder,
        node: enable !== undefined && node.enable === undefined ? { ...node, enable } : node,
      }
    })
    this.#onFields?.(pairs, this.#roles)

    return {
      kind: 'form-fields',
      fields: pairs.map(({ node }) => node),
      ...(Object.keys(this.#roles).length > 0 && { roles: this.#roles }),
      ...(this.#peers.length > 0 && { peers: this.#peers }),
      ...(this.#reveal !== undefined && { reveal: this.#reveal[TO_NODE](ctx) }),
    } satisfies FormFieldsNode
  }
}
