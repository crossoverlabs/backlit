/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  FieldRole,
  TextDisplayVariant,
  TextField,
  TextIndicatorValue,
  Tone,
} from '@backlit/contract'
import type { Prettify } from '@poppinss/types'

import type { LinkTarget } from '../link_target.ts'
import { completeFieldLink } from './field_link.ts'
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

/** The five meanings a tone can carry ([[0053]]), for the per-record check. */
const TONES: readonly Tone[] = ['neutral', 'info', 'success', 'warning', 'danger']

/**
 * The configuration accepted by a text field. A link is separate from
 * its display and is authored through the `linkTo` builder. The `format`
 * says what the string is ([[0165]]); the input control derives from it.
 * The `displayVariant` says how it is shown: `indicator` draws a mark
 * before the value, with the optional `tone` ([[0200]]).
 */
export type TextFieldOptions<Row = unknown> = Prettify<
  ConditionableOptions<
    Partial<Omit<TextField, 'kind' | 'name' | 'link' | 'displayVariant' | 'inputVariant'>> & {
      link?: LinkTarget<Linkable, Row>
      displayVariant?: TextDisplayVariant
      inputVariant?: 'input' | 'textarea'
    }
  >
>

/**
 * What a per-record callback returns for the indicator variant ([[0200]]):
 * the tone or the colour of this record. A colour is per record only,
 * because a colour a developer writes bypasses the theme ([[0053]]).
 */
export type TextPerRecordOptions = Pick<TextIndicatorValue, 'tone' | 'color'>

/** Builds a text field: a value shown as text. */
export class TextFieldBuilder<Name extends string = string, Row = unknown>
  implements Nodeable<TextField>, FieldBuilderContract<Name, string, Row>
{
  #name: Name
  #options: TextFieldOptions<Row>

  /** The per-record configuration callbacks, in the order they were configured. */
  #perRecord: ((row: Row) => TextPerRecordOptions | undefined)[]

  declare readonly [FIELD_VALUE]?: string

  declare readonly [FIELD_ROW]?: (row: Row) => void

  constructor(
    name: Name,
    options: TextFieldOptions<Row> = {},
    perRecord: ((row: Row) => TextPerRecordOptions | undefined)[] = []
  ) {
    this.#name = name
    this.#options = options
    this.#perRecord = perRecord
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
   * Returns a configured copy and leaves this field unchanged ([[0120]]).
   * An object is static and travels on the node. A callback is read per
   * record, and what it returns travels with each value ([[0132]]).
   */
  configure<R = Row>(options: TextFieldOptions<R>): TextFieldBuilder<Name, R>
  configure<R = Row>(
    perRecord: (row: R) => TextPerRecordOptions | undefined
  ): TextFieldBuilder<Name, R>
  configure(
    options: TextFieldOptions<Row> | ((row: Row) => TextPerRecordOptions | undefined)
  ): TextFieldBuilder<Name, Row> {
    if (typeof options === 'function') {
      return new TextFieldBuilder(this.#name, { ...this.#options }, [...this.#perRecord, options])
    }

    return new TextFieldBuilder(this.#name, { ...this.#options, ...options }, [...this.#perRecord])
  }

  /** Returns an independent copy with the same configuration. */
  clone(): TextFieldBuilder<Name, Row> {
    return new TextFieldBuilder(this.#name, { ...this.#options }, [...this.#perRecord])
  }

  [TO_NODE](ctx?: RequestContext) {
    const { label, link, displayVariant, inputVariant, reveal, enable, ...options } = this.#options

    return {
      kind: 'text',
      name: this.#name,
      label: label ?? '',
      ...options,
      ...(link !== undefined && { link: link[TO_NODE]() }),
      ...(displayVariant !== undefined && { displayVariant }),
      ...(inputVariant !== undefined ? { inputVariant } : {}),
      ...(reveal !== undefined && { reveal: reveal[TO_NODE](ctx as RequestContext) }),
      ...(enable !== undefined && { enable: enable[TO_NODE](ctx as RequestContext) }),
    } satisfies TextField
  }

  /**
   * Builds the value for one record: the raw value converted through the
   * remapper registry ([[0131]]), with the indicator's per-record tone or
   * colour beside it when a callback gave one ([[0200]]). A per-record
   * option on a field without the indicator variant is a defect. The
   * input role gets the plain string, because a form draws no mark. A
   * field link completes on the field itself ([[0132]]): the node carries
   * the address, and the value carries the link's per-record members.
   */
  [VALUE_FOR](
    row: Row,
    node: TextField,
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

    if (converted === undefined || converted === null || options.role === 'input') {
      return completeFieldLink(this.#options.link, row, converted, options.role)
    }

    const indicator: TextPerRecordOptions = {}
    for (const perRecord of this.#perRecord) {
      Object.assign(indicator, perRecord(row))
    }

    if (indicator.tone === undefined && indicator.color === undefined) {
      return completeFieldLink(this.#options.link, row, converted, options.role)
    }

    if (this.#options.displayVariant !== 'indicator') {
      return report('a per-record tone or colour needs the indicator display variant')
    }

    if (indicator.tone !== undefined && !TONES.includes(indicator.tone)) {
      return report(`expected a tone of ${TONES.join(', ')}, got ${JSON.stringify(indicator.tone)}`)
    }

    if (indicator.color !== undefined && indicator.color.trim() === '') {
      return report('expected a CSS colour string')
    }

    const value = { value: converted as string, ...indicator } satisfies TextIndicatorValue

    return completeFieldLink(this.#options.link, row, value, options.role)
  }
}
