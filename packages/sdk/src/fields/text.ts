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

/** Builds a text field: a string value, optionally carrying a tone. */
export class TextFieldBuilder<Name extends string = string, Row = unknown>
  extends FieldBuilder
  implements FieldBuilderContract<Name, string, Row>
{
  #name: Name
  #options: TextFieldOptions
  #recordOptions: RecordOptions<Row, TextFieldRecordOptions>

  declare readonly [FIELD_VALUE]?: string

  declare readonly [FIELD_ROW]?: (row: Row) => void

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

  get [FIELD_NAME](): Name {
    return this.#name
  }

  /**
   * Returns a configured copy with a per-record callback appended, leaving
   * this field unchanged. The callback returns only the options of
   * `TextFieldRecordOptions`: each other key is `never`.
   */
  configure<NextRow = Row, Options extends TextFieldRecordOptions = TextFieldRecordOptions>(
    callback: (row: NextRow) => Options & {
      [Key in keyof Options]: Key extends keyof TextFieldRecordOptions ? Options[Key] : never
    }
  ): TextFieldBuilder<Name, Row & NextRow>
  /** Returns a configured copy with updated options, leaving this field unchanged. */
  configure<R = Row>(options: TextFieldOptions): TextFieldBuilder<Name, R>
  configure<NextRow = Row>(
    optionsOrCallback: TextFieldOptions | TextFieldConfigureCallback<NextRow>
  ): TextFieldBuilder<Name, Row & NextRow> {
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

  /** Returns an independent copy with the same configuration and callbacks. */
  clone(): TextFieldBuilder<Name, Row> {
    return new TextFieldBuilder(this.#name, { ...this.#options }, this.#recordOptions.clone())
  }

  /**
   * Builds the node in the role that the block asks for, or in its fallback
   * role. The node carries `tone` only when its variant is `badge` or
   * `indicator`.
   */
  [NODE_FOR](options: FieldNodeOptions): TextField {
    const { label, description, tone } = this.#options
    const roleAndVariant = this.resolveRoleAndVariant('text', this.#name, options, this.#options)
    const acceptsTone = this.#acceptsTone(roleAndVariant.role, roleAndVariant.variant)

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

    const { tone } = this.#recordOptions.forRow(row)
    const acceptsTone = this.#acceptsTone(node.role, 'variant' in node ? node.variant : undefined)

    if (typeof remapped === 'string' && acceptsTone && tone !== undefined) {
      return { value: remapped, tone }
    }

    return remapped
  }

  /** A tone goes out only with the `badge` and `indicator` variants, outside the input role. */
  #acceptsTone(role: FieldRole, variant: string | undefined): boolean {
    return role !== 'input' && (variant === 'badge' || variant === 'indicator')
  }
}
