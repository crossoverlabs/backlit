/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { BooleanField } from '@usebacklit/protocol'

import { FieldBuilder } from './field_builder.ts'
import { remappers } from '../field_remappers/main.ts'
import { FIELD_NAME, NODE_FOR, VALUE_FOR } from '../symbols.ts'
import type { FIELD_ROW, FIELD_VALUE } from '../symbols.ts'
import type {
  BooleanFieldOptions,
  FieldBuilderContract,
  FieldNodeOptions,
  ReportDefect,
} from '../types/main.ts'

/**
 * Builds a boolean field: a value that is either true or false.
 */
export class BooleanFieldBuilder<Name extends string = string, Row = unknown>
  extends FieldBuilder
  implements FieldBuilderContract<Name, boolean, Row>
{
  /**
   * The name of the field, which is the key of its value in a record
   */
  #name: Name

  /**
   * The options of the field, such as its label and its variants
   */
  #options: BooleanFieldOptions

  /**
   * The value that the field sends, at the type level only
   */
  declare readonly [FIELD_VALUE]?: boolean

  /**
   * The row that the field reads, at the type level only
   */
  declare readonly [FIELD_ROW]?: (row: Row) => void

  /**
   * @param name - The name of the field, which is the key of its value in a record
   * @param options - The options of the field
   *
   * @example
   * ```ts
   * const isPaid = new BooleanFieldBuilder('isPaid', { label: 'Paid' })
   * ```
   */
  constructor(name: Name, options: BooleanFieldOptions = {}) {
    super()
    this.#name = name
    this.#options = options
  }

  /**
   * The name of the field, so a resource can look the field up by it.
   *
   * @example
   * ```ts
   * const name = isPaid[FIELD_NAME]
   * ```
   */
  get [FIELD_NAME](): Name {
    return this.#name
  }

  /**
   * Returns a configured copy and leaves this field unchanged.
   *
   * @param options - The options to merge over the options of the field
   *
   * @example
   * ```ts
   * const isPaid = fields.boolean('isPaid').configure({ summaryVariant: 'badge' })
   * ```
   */
  configure<R = Row>(options: BooleanFieldOptions): BooleanFieldBuilder<Name, R> {
    return new BooleanFieldBuilder(this.#name, { ...this.#options, ...options })
  }

  /**
   * Returns an independent copy with the same configuration.
   *
   * @example
   * ```ts
   * const copy = isPaid.clone()
   * ```
   */
  clone(): BooleanFieldBuilder<Name, Row> {
    return new BooleanFieldBuilder(this.#name, { ...this.#options })
  }

  /**
   * Builds the node in the role that the block asks for, or in its fallback
   * role. The node carries the role that was used, and the variant of the
   * field for that role.
   *
   * @param options - The role that the block asks for, and its fallback role
   *
   * @example
   * ```ts
   * const node = isPaid[NODE_FOR]({ role: 'summary' })
   * ```
   */
  [NODE_FOR](options: FieldNodeOptions): BooleanField {
    const { label, description } = this.#options

    return {
      kind: 'boolean',
      name: this.#name,
      label: label ?? '',
      ...(description !== undefined && { description }),
      ...this.resolveRoleAndVariant('boolean', this.#name, options, this.#options),
    }
  }

  /**
   * Builds the value for one record: the raw value converted through the
   * remapper registry, for the role of the node.
   *
   * @param row - The record to read the value from
   * @param node - The node that `NODE_FOR` gave
   * @param report - Receives the defect when the value cannot be converted
   *
   * @example
   * ```ts
   * const value = isPaid[VALUE_FOR](order, node, report)
   * ```
   */
  [VALUE_FOR](row: Row, node: BooleanField, report: ReportDefect): unknown {
    const record = row as Record<string, unknown>
    return remappers.remapField(node, record, record[this.#name], report)
  }
}
