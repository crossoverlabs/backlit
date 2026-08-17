/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Field, FieldRole, GroupField } from '@backlit/contract'
import type { Prettify } from '@poppinss/types'

import { remappers } from '../../field_remappers/main.ts'
import type { FieldBuilderContract, Nodeable, ReportDefect } from '../../types.ts'
import { FIELD_NAME, TO_NODE, VALUE_FOR } from '../../symbols.ts'
import type { RequestContext } from '../../request_context.ts'

/** The configuration accepted by a group field. */
export type GroupFieldOptions = Prettify<Partial<Omit<GroupField, 'kind' | 'name' | 'fields'>>>

/** Builds several fields as one property of a record. */
export class GroupFieldBuilder<Name extends string = string>
  implements Nodeable<GroupField>, FieldBuilderContract<Name>
{
  #name: Name
  #fields: Nodeable<Field>[]
  #options: GroupFieldOptions

  constructor(name: Name, fields: Nodeable<Field>[], options: GroupFieldOptions = {}) {
    this.#name = name
    this.#fields = fields
    this.#options = options
  }

  get [FIELD_NAME](): Name {
    return this.#name
  }

  /** Returns a configured copy and leaves this field unchanged. */
  configure(options: GroupFieldOptions): GroupFieldBuilder<Name> {
    const cloned = this.clone()
    cloned.#options = { ...cloned.#options, ...options }
    return cloned
  }

  /** Returns an independent copy with the same fields and configuration. */
  clone(): GroupFieldBuilder<Name> {
    return new GroupFieldBuilder(this.#name, [...this.#fields], { ...this.#options })
  }

  [TO_NODE](ctx: RequestContext) {
    return {
      kind: 'group',
      name: this.#name,
      ...this.#options,
      label: this.#options.label ?? '',
      fields: this.#fields.map((field) => field[TO_NODE](ctx)),
    } satisfies GroupField
  }

  /**
   * Builds the value for one record. The members read off the record the
   * group itself reads from — a group is one property on the wire, not
   * in the source ([[0068]]) — and each member produces its own value
   * the way it does at the top level ([[0131]]). A member's defect names
   * the member and leaves its key off, the same rule as everywhere.
   */
  [VALUE_FOR](
    row: Record<string, unknown>,
    node: GroupField,
    report: ReportDefect,
    options: { role?: FieldRole } = {}
  ): Record<string, unknown> | undefined {
    const value: Record<string, unknown> = {}

    this.#fields.forEach((member, at) => {
      const memberNode = node.fields[at]!
      const memberReport: ReportDefect = (reason) => report(`"${memberNode.name}": ${reason}`)

      const memberValue =
        member[VALUE_FOR] === undefined
          ? remappers.remapField(
              memberNode,
              row,
              row[memberNode.name],
              options.role ?? 'display',
              'display',
              memberReport
            )
          : member[VALUE_FOR](row as never, memberNode, memberReport)

      if (memberValue !== undefined) {
        value[memberNode.name] = memberValue
      }
    })

    return value
  }
}
