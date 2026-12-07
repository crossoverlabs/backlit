/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { TextField, Tone } from '@usebacklit/protocol'

import { FieldBuilder } from './field_builder.ts'
import { remappers } from '../field_remappers/main.ts'
import { FIELD_NAME, NODE_FOR, VALUE_FOR } from '../symbols.ts'
import type { FIELD_ROW, FIELD_VALUE } from '../symbols.ts'
import type {
  FieldBuilderContract,
  FieldNodeOptions,
  ReportDefect,
  TextFieldConfigureCallback,
  TextFieldOptions,
} from '../types/main.ts'

/** Builds a text field: a string value, optionally carrying a tone. */
export class TextFieldBuilder<Name extends string = string, Row = unknown>
  extends FieldBuilder
  implements FieldBuilderContract<Name, string, Row>
{
  #name: Name
  #options: TextFieldOptions
  #callbacks: TextFieldConfigureCallback<Row>[]

  declare readonly [FIELD_VALUE]?: string

  declare readonly [FIELD_ROW]?: (row: Row) => void

  constructor(
    name: Name,
    options: TextFieldOptions = {},
    callbacks: TextFieldConfigureCallback<Row>[] = []
  ) {
    super()
    this.#name = name
    this.#options = options
    this.#callbacks = callbacks
  }

  get [FIELD_NAME](): Name {
    return this.#name
  }

  /** Returns a configured copy with a per-record callback appended, leaving this field unchanged. */
  configure<NextRow = Row>(
    callback: TextFieldConfigureCallback<NextRow>
  ): TextFieldBuilder<Name, Row & NextRow>
  /** Returns a configured copy with updated options, leaving this field unchanged. */
  configure<R = Row>(options: TextFieldOptions): TextFieldBuilder<Name, R>
  configure<NextRow = Row>(
    optionsOrCallback: TextFieldOptions | TextFieldConfigureCallback<NextRow>
  ): TextFieldBuilder<Name, Row & NextRow> {
    if (typeof optionsOrCallback === 'function') {
      const callbacks = [
        ...(this.#callbacks as unknown as TextFieldConfigureCallback<Row & NextRow>[]),
        optionsOrCallback as unknown as TextFieldConfigureCallback<Row & NextRow>,
      ]
      return new TextFieldBuilder<Name, Row & NextRow>(this.#name, { ...this.#options }, callbacks)
    }

    return new TextFieldBuilder<Name, Row & NextRow>(
      this.#name,
      { ...this.#options, ...optionsOrCallback },
      [...(this.#callbacks as unknown as TextFieldConfigureCallback<Row & NextRow>[])]
    )
  }

  /** Returns an independent copy with the same configuration and callbacks. */
  clone(): TextFieldBuilder<Name, Row> {
    return new TextFieldBuilder(this.#name, { ...this.#options }, [...this.#callbacks])
  }

  /**
   * Builds the node in the role that the block asks for, or in its fallback
   * role. The node carries `tone` only when its variant is `badge` or
   * `indicator`.
   */
  [NODE_FOR](options: FieldNodeOptions): TextField {
    const { label, description, tone } = this.#options
    const roleAndVariant = this.resolveRoleAndVariant('text', this.#name, options, this.#options)
    const acceptsTone =
      roleAndVariant.role !== 'input' &&
      (roleAndVariant.variant === 'badge' || roleAndVariant.variant === 'indicator')

    return {
      kind: 'text',
      name: this.#name,
      label: label ?? '',
      ...(description !== undefined && { description }),
      ...(acceptsTone && tone !== undefined && { tone }),
      ...roleAndVariant,
    } as TextField
  }

  /**
   * Builds the value for one record: the raw value normalized through the
   * remapper registry for the role of the node, then wrapped as `{ value, tone }`
   * when a `configure` callback returns a tone and the node's variant is `badge`
   * or `indicator`.
   */
  [VALUE_FOR](row: Row, node: TextField, report: ReportDefect): unknown {
    const record = row as Record<string, unknown>
    const remapped = remappers.remapField(node, record, record[this.#name], report)

    let tone: Tone | undefined
    for (const callback of this.#callbacks) {
      const configured = callback(row)
      if (configured.tone !== undefined) {
        tone = configured.tone
      }
    }

    const acceptsTone =
      node.role !== 'input' &&
      'variant' in node &&
      (node.variant === 'badge' || node.variant === 'indicator')

    if (typeof remapped === 'string' && acceptsTone && tone !== undefined) {
      return { value: remapped, tone }
    }

    return remapped
  }
}
