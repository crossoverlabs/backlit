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
   * Record key that holds the field value.
   */
  #name: Name

  /**
   * Field label, variants and tone.
   */
  #options: TextFieldOptions

  /**
   * Callbacks that compute options for each record.
   */
  #recordOptions: RecordOptions<Row, TextFieldRecordOptions>

  /**
   * Type of the normalized field value. This member exists only for type
   * checking.
   *
   * @example
   * ```ts
   * type Value = Exclude<TextFieldBuilder[typeof FIELD_VALUE], undefined>
   * ```
   */
  declare readonly [FIELD_VALUE]?: string

  /**
   * Type of the record this field reads. This member exists only for type
   * checking.
   *
   * @example
   * ```ts
   * type Row = Parameters<NonNullable<TextFieldBuilder[typeof FIELD_ROW]>>[0]
   * ```
   */
  declare readonly [FIELD_ROW]?: (row: Row) => void

  /**
   * @param name - Record key that holds the field value
   * @param options - The options of the field
   * @param recordOptions - Callbacks that compute options for each record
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
   * The record key for this field’s value.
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
   * Return a copy with the callback appended. The callback can return only keys
   * from `TextFieldRecordOptions`. TypeScript assigns other keys the type
   * `never`.
   *
   * @param callback - Returns options for one record
   *
   * @example
   * ```ts
   * const status = fields.text('status', { summaryVariant: 'badge' }).configure((order: Order) => ({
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
   * @param options - Options that override the current field settings
   *
   * @example
   * ```ts
   * const status = fields.text('status').configure({ summaryVariant: 'badge' })
   * ```
   */
  configure<NextRow = Row>(options: TextFieldOptions): TextFieldBuilder<Name, NextRow>
  configure<NextRow = Row>(
    optionsOrCallback: TextFieldOptions | TextFieldConfigureCallback<NextRow>
  ): TextFieldBuilder<Name, Row & NextRow> {
    /**
     * Register the callback for later evaluation on each record.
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
   * Build the node for the requested role or its fallback. Include tone only
   * for badges and indicators.
   *
   * @param options - Requested role and optional fallback role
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
   * Normalize the field value using the remapper for the node’s role. For
   * badges and indicators, include the tone returned by a `configure` callback
   * as `{ value, tone }`.
   *
   * @param row - The record to read the value from
   * @param node - Field node returned by `NODE_FOR`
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
    const shouldIncludeRecordTone =
      typeof remapped === 'string' && canHaveTone && tone !== undefined

    /**
     * Include the record’s tone alongside its value.
     */
    if (shouldIncludeRecordTone) {
      return { value: remapped, tone }
    }

    return remapped
  }

  /**
   * Only badges and indicators outside the Input role support tone.
   */
  #canHaveTone(role: FieldRole, variant: string | undefined): boolean {
    const isTonedVariant = variant === 'badge' || variant === 'indicator'
    return role !== 'input' && isTonedVariant
  }
}
