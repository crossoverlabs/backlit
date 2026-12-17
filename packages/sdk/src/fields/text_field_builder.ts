/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { FieldRole, TextField } from '@usebacklit/protocol'

import { FieldBuilder } from './field_builder.ts'
import { remappers } from '../field_remappers/main.ts'
import { RecordOptions } from '../record_options/record_options.ts'
import { FIELD_NAME, NODE_FOR, VALUE_FOR } from '../symbols.ts'
import type { FIELD_ROW, FIELD_VALUE } from '../symbols.ts'
import type {
  FieldBuilderContract,
  FieldNodeOptions,
  ReportDefect,
  TextFieldConfigureCallback,
  TextFieldOptions,
  TextFieldRecordOptions,
} from '../types/main.ts'

/**
 * Builds a text field: a string value, optionally carrying a tone.
 */
export class TextFieldBuilder<Name extends string = string, Row = unknown>
  extends FieldBuilder
  implements FieldBuilderContract<Name, string, Row>
{
  /**
   * The name of the field, which is the key of its value in a record
   */
  #name: Name

  /**
   * The options of the field, such as its label, its variants and its tone
   */
  #options: TextFieldOptions

  /**
   * The `configure` callbacks that give options for each record
   */
  #recordOptions: RecordOptions<Row, TextFieldRecordOptions>

  /**
   * The value that the field sends, at the type level only
   */
  declare readonly [FIELD_VALUE]?: string

  /**
   * The row that the field reads, at the type level only
   */
  declare readonly [FIELD_ROW]?: (row: Row) => void

  /**
   * @param name - The name of the field, which is the key of its value in a record
   * @param options - The options of the field
   * @param recordOptions - The `configure` callbacks that give options for each record
   *
   * @example
   * ```ts
   * const status = new TextFieldBuilder('status', { summaryVariant: 'badge' })
   * ```
   */
  constructor(
    name: Name,
    options: TextFieldOptions = {},
    recordOptions = new RecordOptions<Row, TextFieldRecordOptions>()
  ) {
    super()
    this.#name = name
    this.#options = options
    this.#recordOptions = recordOptions
  }

  /**
   * The name of the field, so a resource can look the field up by it.
   *
   * @example
   * ```ts
   * const name = status[FIELD_NAME]
   * ```
   */
  get [FIELD_NAME](): Name {
    return this.#name
  }

  /**
   * Returns a configured copy with a per-record callback appended, leaving
   * this field unchanged. The callback returns only the options of
   * `TextFieldRecordOptions`: each other key is `never`.
   *
   * @param callback - Gives the options of one record
   *
   * @example
   * ```ts
   * const status = fields.text('status').configure((order: Order) => ({
   *   tone: order.isLate ? 'danger' : 'neutral',
   * }))
   * ```
   */
  configure<NextRow = Row, Options extends TextFieldRecordOptions = TextFieldRecordOptions>(
    callback: (row: NextRow) => Options & {
      [Key in keyof Options]: Key extends keyof TextFieldRecordOptions ? Options[Key] : never
    }
  ): TextFieldBuilder<Name, Row & NextRow>
  /**
   * Returns a configured copy with updated options, leaving this field unchanged.
   *
   * @param options - The options to merge over the options of the field
   *
   * @example
   * ```ts
   * const status = fields.text('status').configure({ summaryVariant: 'badge' })
   * ```
   */
  configure<R = Row>(options: TextFieldOptions): TextFieldBuilder<Name, R>
  configure<NextRow = Row>(
    optionsOrCallback: TextFieldOptions | TextFieldConfigureCallback<NextRow>
  ): TextFieldBuilder<Name, Row & NextRow> {
    /**
     * A callback adds the options of each record
     */
    if (typeof optionsOrCallback === 'function') {
      return new TextFieldBuilder<Name, Row & NextRow>(
        this.#name,
        { ...this.#options },
        this.#recordOptions.with(optionsOrCallback)
      )
    }

    return new TextFieldBuilder<Name, Row & NextRow>(
      this.#name,
      { ...this.#options, ...optionsOrCallback },
      this.#recordOptions.clone()
    )
  }

  /**
   * Returns an independent copy with the same configuration and callbacks.
   *
   * @example
   * ```ts
   * const copy = status.clone()
   * ```
   */
  clone(): TextFieldBuilder<Name, Row> {
    return new TextFieldBuilder(this.#name, { ...this.#options }, this.#recordOptions.clone())
  }

  /**
   * Builds the node in the role that the block asks for, or in its fallback
   * role. The node carries `tone` only when its variant is `badge` or
   * `indicator`.
   *
   * @param options - The role that the block asks for, and its fallback role
   *
   * @example
   * ```ts
   * const node = status[NODE_FOR]({ role: 'summary' })
   * ```
   */
  [NODE_FOR](options: FieldNodeOptions): TextField {
    const { label, description, tone } = this.#options
    const roleAndVariant = this.resolveRoleAndVariant('text', this.#name, options, this.#options)
    const canHaveTone = this.#canHaveTone(roleAndVariant.role, roleAndVariant.variant)

    return {
      kind: 'text',
      name: this.#name,
      label: label ?? '',
      ...(description !== undefined && { description }),
      ...(canHaveTone && tone !== undefined && { tone }),
      ...roleAndVariant,
    }
  }

  /**
   * Builds the value for one record: the raw value normalized through the
   * remapper registry for the role of the node, then wrapped as `{ value, tone }`
   * when a `configure` callback returns a tone and the node's variant is `badge`
   * or `indicator`.
   *
   * @param row - The record to read the value from
   * @param node - The node that `NODE_FOR` gave
   * @param report - Receives the defect when the value cannot be converted
   *
   * @example
   * ```ts
   * const value = status[VALUE_FOR](order, node, report)
   * ```
   */
  [VALUE_FOR](row: Row, node: TextField, report: ReportDefect): unknown {
    const record = row as Record<string, unknown>
    const remapped = remappers.remapField(node, record, record[this.#name], report)

    const { tone } = this.#recordOptions.forRow(row)
    const canHaveTone = this.#canHaveTone(node.role, 'variant' in node ? node.variant : undefined)
    const hasRecordTone = typeof remapped === 'string' && canHaveTone && tone !== undefined

    /**
     * A tone of the record goes with the value, as `{ value, tone }`
     */
    if (hasRecordTone) {
      return { value: remapped, tone }
    }

    return remapped
  }

  /**
   * Tells if a node carries a tone. A tone goes out only with the `badge`
   * and `indicator` variants, outside the input role.
   */
  #canHaveTone(role: FieldRole, variant: string | undefined): boolean {
    const isTonedVariant = variant === 'badge' || variant === 'indicator'
    return role !== 'input' && isTonedVariant
  }
}
