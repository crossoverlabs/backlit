/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { FieldRole, GroupField } from '@backlit/contract'
import type { Prettify } from '@poppinss/types'

import type { LinkTarget } from '../link_target.ts'
import { completeFieldLink } from './field_link.ts'
import type { ConditionBuilder } from '../condition.ts'
import { assertLookupArgs } from '../../utils.ts'
import type {
  FieldBuilderContract,
  Linkable,
  Nodeable,
  ReportDefect,
  ConditionableOptions,
} from '../../types.ts'
import { FIELD_FOR, FIELD_NAME, FIELD_ROW, TO_NODE, VALUE_FOR } from '../../symbols.ts'
import type { RequestContext } from '../../request_context.ts'

/** The configuration accepted by a group field. */
export type GroupFieldOptions<Row = unknown> = Prettify<
  ConditionableOptions<Partial<Omit<GroupField, 'kind' | 'name' | 'fields' | 'link'>>> & {
    link?: LinkTarget<Linkable, Row>
  }
>

/** Builds several fields as one property of a record. */
export class GroupFieldBuilder<Name extends string = string, Row = unknown>
  implements Nodeable<GroupField>, FieldBuilderContract<Name, never, Row>
{
  #name: Name
  #fields: FieldBuilderContract<string, unknown, never>[]
  #options: GroupFieldOptions<Row>

  declare readonly [FIELD_ROW]?: (row: Row) => void

  constructor(
    name: Name,
    fields: FieldBuilderContract<string, unknown, never>[],
    options: GroupFieldOptions<Row> = {}
  ) {
    this.#name = name
    this.#fields = fields
    this.#options = options
  }

  get [FIELD_NAME](): Name {
    return this.#name
  }

  /** Finds one nested field builder by its path inside this group. */
  [FIELD_FOR](path: string): FieldBuilderContract<string, unknown, never> | undefined {
    const [name, ...rest] = path.split('.')
    const field = this.#fields.find((candidate) => candidate[FIELD_NAME] === name)

    if (field === undefined || rest.length === 0) {
      return field
    }

    return field instanceof GroupFieldBuilder ? field[FIELD_FOR](rest.join('.')) : undefined
  }

  revealWhen<Scope>(condition: ConditionBuilder<Scope>) {
    return this.configure({ reveal: condition })
  }

  enableWhen<Scope>(condition: ConditionBuilder<Scope>) {
    return this.configure({ enable: condition })
  }

  /** Returns a configured copy and leaves this field unchanged. */
  configure<R = Row>(options: GroupFieldOptions<R>): GroupFieldBuilder<Name, R> {
    return new GroupFieldBuilder(this.#name, [...this.#fields], {
      ...this.#options,
      ...options,
    } as GroupFieldOptions<R>)
  }

  /** Returns an independent copy with the same fields and configuration. */
  clone(): GroupFieldBuilder<Name, Row> {
    return new GroupFieldBuilder(this.#name, [...this.#fields], { ...this.#options })
  }

  /**
   * Builds the group node. The group is the record scope for a member's
   * lookup arg ([[0154]]), so each arg must name a member.
   */
  [TO_NODE](ctx: RequestContext) {
    const { link, reveal, enable, ...options } = this.#options
    const fields = this.#fields.map((field) => field[TO_NODE](ctx))
    assertLookupArgs(fields, (name) => this[FIELD_FOR](name) !== undefined)

    return {
      kind: 'group',
      name: this.#name,
      ...options,
      label: this.#options.label ?? '',
      fields,
      ...(link !== undefined && { link: link[TO_NODE]() }),
      ...(reveal !== undefined && { reveal: reveal[TO_NODE](ctx) }),
      ...(enable !== undefined && { enable: enable[TO_NODE](ctx) }),
    } satisfies GroupField
  }

  /**
   * Builds the value for one record. The members read off the record the
   * group itself reads from — a group is one property on the wire, not
   * in the source ([[0068]]) — and each member produces its own value
   * the way it does at the top level ([[0131]]). A member's defect names
   * the member and leaves its key off, the same rule as everywhere.
   *
   * The input role reads the other shape: a form's initial data arrives
   * in wire shape, so the group's value sits nested at its own name and
   * the members convert inside it.
   */
  [VALUE_FOR](
    row: Record<string, unknown>,
    node: GroupField,
    report: ReportDefect,
    options: { role?: FieldRole } = {}
  ): unknown {
    if (options.role === 'input') {
      return this.#inputValueOf(row, node, report)
    }

    const value: Record<string, unknown> = {}

    this.#fields.forEach((member, at) => {
      const memberNode = node.fields[at]!
      const memberReport: ReportDefect = (reason) => report(`"${memberNode.name}": ${reason}`)

      const memberValue = member[VALUE_FOR](row as never, memberNode, memberReport)

      if (memberValue !== undefined) {
        value[memberNode.name] = memberValue
      }
    })

    return completeFieldLink(this.#options.link, row as Row, value, options.role)
  }

  /**
   * Converts the group's initial value for the input role: the object
   * nested at the group's own name, since that is the shape it submits
   * in. Each covered member converts the way the form converts a
   * top-level field; uncovered keys pass through, and a member that
   * could not convert is left off and reported under its name.
   */
  #inputValueOf(row: Record<string, unknown>, node: GroupField, report: ReportDefect): unknown {
    const raw = row[this.#name]
    if (raw === null || raw === undefined) {
      return null
    }

    if (typeof raw !== 'object' || Array.isArray(raw)) {
      return report(`expected an object at the group's name, got ${typeof raw}`)
    }

    const input = raw as Record<string, unknown>
    const converted: Record<string, unknown> = { ...input }

    this.#fields.forEach((member, at) => {
      const memberNode = node.fields[at]!
      if (!Object.hasOwn(input, memberNode.name)) {
        return
      }

      const memberReport: ReportDefect = (reason) => report(`"${memberNode.name}": ${reason}`)
      const value = member[VALUE_FOR](input as never, memberNode, memberReport, {
        role: 'input',
      } as never)

      if (value === undefined) {
        delete converted[memberNode.name]
      } else {
        converted[memberNode.name] = value
      }
    })

    return converted
  }
}
