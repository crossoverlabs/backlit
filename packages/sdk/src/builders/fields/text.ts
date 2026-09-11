/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { FieldRole, TextDisplayVariant, TextField } from '@backlit/contract'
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

/**
 * The configuration accepted by a text field. A link is separate from
 * its display and is authored through the `linkTo` builder. The `format`
 * says what the string is ([[0165]]); the input control derives from it.
 * The built-in text field has no display variant; the option exists for
 * an extension that adds one.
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

/** Builds a text field: a value shown as text. */
export class TextFieldBuilder<Name extends string = string, Row = unknown>
  implements Nodeable<TextField>, FieldBuilderContract<Name, string, Row>
{
  #name: Name
  #options: TextFieldOptions<Row>

  declare readonly [FIELD_VALUE]?: string

  declare readonly [FIELD_ROW]?: (row: Row) => void

  constructor(name: Name, options: TextFieldOptions<Row> = {}) {
    this.#name = name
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
  configure<R = Row>(options: TextFieldOptions<R>): TextFieldBuilder<Name, R> {
    return new TextFieldBuilder(this.#name, {
      ...this.#options,
      ...options,
    } as TextFieldOptions<R>)
  }

  /** Returns an independent copy with the same configuration. */
  clone(): TextFieldBuilder<Name, Row> {
    return new TextFieldBuilder(this.#name, { ...this.#options })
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
   * remapper registry ([[0131]]). A field link completes on the field
   * itself ([[0132]]): the node carries the address, and the value
   * carries the converted text with the link's per-record members beside
   * it — no registry is involved.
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

    return completeFieldLink(this.#options.link, row, converted, options.role)
  }
}
