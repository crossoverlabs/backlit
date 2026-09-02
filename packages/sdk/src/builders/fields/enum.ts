/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  EnumDisplayVariant,
  EnumField,
  EnumOption,
  FieldRole,
  LinkTargetAddress,
} from '@backlit/contract'
import type { Prettify } from '@poppinss/types'

import { LinkTarget } from '../link_target.ts'
import type { ConditionBuilder } from '../condition.ts'
import type { RequestContext } from '../../request_context.ts'
import { remappers } from '../../field_remappers/main.ts'
import type {
  FieldBuilderContract,
  Linkable,
  Nodeable,
  ReportDefect,
  ConditionableOptions,
} from '../../types.ts'
import { FIELD_NAME, FIELD_ROW, FIELD_VALUE, TO_NODE, VALUE_FOR } from '../../symbols.ts'

/**
 * The configuration accepted by an enum field. The variants come from
 * the contract, with one swap: a link is authored as its builder — the
 * address node is the wire's half, and a hand-written one does not
 * typecheck.
 */
export type EnumFieldOptions<Row = unknown> = Prettify<
  ConditionableOptions<
    Partial<Omit<EnumField, 'kind' | 'name' | 'options' | 'displayVariant'>> & {
      displayVariant?: Exclude<EnumDisplayVariant, LinkTargetAddress> | LinkTarget<Linkable, Row>
    }
  >
>

/** Builds an enum field: a value drawn from a fixed set of options. */
export class EnumFieldBuilder<
  Name extends string = string,
  Choices extends readonly EnumOption[] = readonly EnumOption[],
  Row = unknown,
>
  implements Nodeable<EnumField>, FieldBuilderContract<Name, Choices[number]['value'], Row>
{
  #name: Name
  #choices: Choices
  #options: EnumFieldOptions<Row>

  declare readonly [FIELD_VALUE]?: Choices[number]['value']

  declare readonly [FIELD_ROW]?: (row: Row) => void

  constructor(name: Name, choices: Choices, options: EnumFieldOptions<Row> = {}) {
    this.#name = name
    this.#choices = choices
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

  /** Returns a configured copy and leaves this field unchanged ([[0120]]). */
  configure<R = Row>(options: EnumFieldOptions<R>): EnumFieldBuilder<Name, Choices, R> {
    return new EnumFieldBuilder(
      this.#name,
      [...this.#choices] as unknown as Choices,
      {
        ...this.#options,
        ...options,
      } as EnumFieldOptions<R>
    )
  }

  /** Returns the declared option values in their original order. */
  getOptionValues(): { [Index in keyof Choices]: Choices[Index]['value'] } {
    return this.#choices.map((option) => option.value) as {
      [Index in keyof Choices]: Choices[Index]['value']
    }
  }

  /** Returns the declared option labels in their original order. */
  getOptionLabels(): { [Index in keyof Choices]: Choices[Index]['label'] } {
    return this.#choices.map((option) => option.label) as {
      [Index in keyof Choices]: Choices[Index]['label']
    }
  }

  /** Returns an independent copy with the same options and configuration. */
  clone(): EnumFieldBuilder<Name, Choices, Row> {
    return new EnumFieldBuilder<Name, Choices, Row>(
      this.#name,
      [...this.#choices] as unknown as Choices,
      { ...this.#options }
    )
  }

  [TO_NODE](ctx?: RequestContext) {
    const { label, displayVariant, reveal, enable, ...options } = this.#options

    return {
      kind: 'enum',
      name: this.#name,
      ...options,
      label: label ?? '',
      options: [...this.#choices],
      ...(displayVariant !== undefined
        ? {
            displayVariant:
              displayVariant instanceof LinkTarget ? displayVariant[TO_NODE]() : displayVariant,
          }
        : {}),
      ...(reveal !== undefined && { reveal: reveal[TO_NODE](ctx as RequestContext) }),
      ...(enable !== undefined && { enable: enable[TO_NODE](ctx as RequestContext) }),
    } satisfies EnumField
  }

  /**
   * Builds the value for one record: the raw value converted through the
   * remapper registry ([[0131]]). A link variant completes on the field
   * itself ([[0132]]): the node carries the address, and the value
   * carries the converted value with the link's per-record members
   * beside it — no registry is involved.
   */
  [VALUE_FOR](
    row: Row,
    node: EnumField,
    report: ReportDefect,
    options: { role?: FieldRole } = {}
  ): unknown {
    const record = row as Record<string, unknown>

    if (!Object.hasOwn(record, this.#name)) {
      return report('the field is missing from the record')
    }

    const converted = remappers.remapField(
      node,
      record,
      record[this.#name],
      options.role ?? 'display',
      'display',
      report
    )

    const variant = this.#options.displayVariant
    if (converted === undefined || converted === null || !(variant instanceof LinkTarget)) {
      return converted
    }

    const link = variant[VALUE_FOR](row, variant[TO_NODE](), report)
    if (link === undefined) {
      return converted
    }

    return { value: converted, ...link }
  }
}
