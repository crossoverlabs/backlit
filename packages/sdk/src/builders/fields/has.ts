/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { FieldRole, HasField } from '@backlit/contract'
import type { Prettify } from '@poppinss/types'

import type { LinkTarget } from '../link_target.ts'
import { completeFieldLink } from './field_link.ts'
import type { ConditionBuilder } from '../condition.ts'
import { E_MISSING_RELATION_DISPLAY } from '../../errors.ts'
import { FIELD_NAME, FIELD_ROW, TO_NODE, VALUE_FOR } from '../../symbols.ts'
import type { RequestContext } from '../../request_context.ts'
import type {
  FieldBuilderContract,
  Linkable,
  Nodeable,
  ReportDefect,
  ConditionableOptions,
} from '../../types.ts'

/** The configuration accepted by a has field. */
export type HasFieldOptions<
  TargetRow = never,
  Names extends string = string,
  Row = unknown,
> = Prettify<
  ConditionableOptions<
    Partial<Omit<HasField, 'kind' | 'name' | 'display' | 'link'>> & {
      link?: LinkTarget<Linkable, Row>
      /**
       * How the relationship displays: a field of the target resource,
       * named or given as a configured instance — a group of them
       * included. The named field renders each related record by its own
       * kind, and its callbacks read the target's record ([[0130]]).
       */
      display?: Names | FieldBuilderContract<string, unknown, TargetRow>
    }
  >
>

/**
 * Builds a relation from records on another resource back to this one.
 *
 * It reads the way a ref does ([[0131]]): a relation reshapes and never
 * reformats, so each related record is read through the field `display`
 * names and that field produces the value. The direction forces the one
 * difference — a set of records is never one input.
 */
export class HasFieldBuilder<Name extends string = string, TargetRow = never, Row = unknown>
  implements Nodeable<HasField>, FieldBuilderContract<Name, never, Row>
{
  #name: Name
  #of: () => unknown
  #options: HasFieldOptions<TargetRow, string, Row>

  declare readonly [FIELD_ROW]?: (row: Row) => void

  constructor(
    name: Name,
    of: () => unknown,
    options: HasFieldOptions<TargetRow, string, Row> = {}
  ) {
    this.#name = name
    this.#of = of
    this.#options = options
  }

  get [FIELD_NAME](): Name {
    return this.#name
  }

  revealWhen<Scope>(condition: ConditionBuilder<Scope>) {
    return this.configure({ reveal: condition })
  }

  enableWhen<Scope>(condition: ConditionBuilder<Scope>) {
    return this.configure({ enable: condition })
  }

  /**
   * Returns a configured copy and leaves this field unchanged
   * ([[0120]]). A display given here reads the target's record, the
   * same context the factory gives ([[0130]]).
   */
  configure<R = Row>(
    options: HasFieldOptions<TargetRow, string, R>
  ): HasFieldBuilder<Name, TargetRow, R> {
    return new HasFieldBuilder(this.#name, this.#of, {
      ...this.#options,
      ...options,
    } as HasFieldOptions<TargetRow, string, R>)
  }

  /** Returns an independent copy with the same declaration and configuration. */
  clone(): HasFieldBuilder<Name, TargetRow, Row> {
    return new HasFieldBuilder(this.#name, this.#of, { ...this.#options })
  }

  /**
   * Resolves the display field: the named field of the target resource,
   * read through the thunk at emit, or the configured instance as given.
   */
  #display(): FieldBuilderContract<string, unknown, never> {
    const display = this.#options.display

    if (display === undefined) {
      throw new E_MISSING_RELATION_DISPLAY([this.#name])
    }

    if (typeof display !== 'string') {
      return display
    }

    const target = this.#of() as { get(name: string): FieldBuilderContract<string, unknown, never> }
    return target.get(display)
  }

  [TO_NODE](ctx: RequestContext) {
    const { label, display: omittedDisplay, link, reveal, enable, ...options } = this.#options

    return {
      kind: 'has',
      name: this.#name,
      ...options,
      label: label ?? '',
      display: this.#display()[TO_NODE](ctx),
      ...(link !== undefined && { link: link[TO_NODE]() }),
      ...(reveal !== undefined && { reveal: reveal[TO_NODE](ctx) }),
      ...(enable !== undefined && { enable: enable[TO_NODE](ctx) }),
    } satisfies HasField
  }

  /**
   * Builds the value for one record by delegating each related record to
   * the display field, the way a ref does ([[0131]]). The input role
   * converts through the display role: a set of records is never one
   * input ([[0130]]), so a form shows a has the way the display side
   * does.
   */
  [VALUE_FOR](
    row: Record<string, unknown>,
    node: HasField,
    report: ReportDefect,
    options: { role?: FieldRole } = {}
  ): unknown {
    if (!Object.hasOwn(row, this.#name)) {
      return report('the field is missing from the record')
    }

    const raw = row[this.#name]
    if (raw === null || raw === undefined) {
      return null
    }

    if (!Array.isArray(raw)) {
      return report(`expected an array of related records, got ${typeof raw}`)
    }

    const display = this.#display()
    const delegated = options.role === 'input' ? { ...options, role: 'display' as const } : options
    const values: unknown[] = []

    for (const member of raw) {
      if (typeof member !== 'object' || member === null || Array.isArray(member)) {
        return report(`expected a related record, got ${typeof member}`)
      }

      const related = member as Record<string, unknown>

      const value = display[VALUE_FOR](related as never, node.display, report, delegated as never)

      if (value === undefined) {
        return undefined
      }

      values.push(value)
    }

    return completeFieldLink(this.#options.link, row as Row, values, options.role)
  }
}
