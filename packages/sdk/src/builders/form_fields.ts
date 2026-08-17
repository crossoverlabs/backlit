/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Field, FieldRole, FormFieldsNode } from '@backlit/contract'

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

  /**
   * Told the fields this block emitted, at the moment it emits them — each
   * builder with the node it built, so the listener can convert values
   * through the builder ([[0131]]). The form that minted this block listens
   * here to remap its initial values against exactly what reached the tree —
   * a block that never emits never reports, so the two cannot disagree. The
   * block itself knows nothing about what the listener does.
   */
  #onEmit:
    | ((
        fields: { builder: FieldBuilderContract<string, unknown, never>; node: Field }[],
        roles: Partial<Record<string, FieldRole>>
      ) => void)
    | undefined

  /**
   * Takes the fields this block holds, and optionally whoever wants to know
   * when they are emitted. There is nothing to add later — a block is its
   * fields, and a second run of fields is a second block.
   */
  constructor(
    fields: FieldBuilderContract<ExtractFieldNames<Fields>>[],
    onEmit?: (
      fields: { builder: FieldBuilderContract<string, unknown, never>; node: Field }[],
      roles: Partial<Record<string, FieldRole>>
    ) => void
  ) {
    this.#fields = fields
    this.#onEmit = onEmit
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

  /**
   * Builds the form-fields node, reporting the emitted fields — builder and
   * node together — before handing the node back. The peers are left off
   * entirely when none were declared.
   */
  [TO_NODE](ctx: RequestContext): FormFieldsNode {
    const pairs = this.#fields.map((builder) => ({ builder, node: builder[TO_NODE](ctx) }))
    this.#onEmit?.(pairs, this.#roles)

    return {
      kind: 'form-fields',
      fields: pairs.map(({ node }) => node),
      ...(Object.keys(this.#roles).length > 0 && { roles: this.#roles }),
      ...(this.#peers.length > 0 && { peers: this.#peers }),
    } satisfies FormFieldsNode
  }
}
