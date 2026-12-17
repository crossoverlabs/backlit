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
   * Record key that holds the field value.
   */
  #name: Name

  /**
   * Field label and variant options.
   */
  #options: BooleanFieldOptions

  /**
   * Type of the normalized field value. This member exists only for type
   * checking.
   *
   * @example
   * ```ts
   * type Value = Exclude<BooleanFieldBuilder[typeof FIELD_VALUE], undefined>
   * ```
   */
  declare readonly [FIELD_VALUE]?: boolean

  /**
   * Type of the record this field reads. This member exists only for type
   * checking.
   *
   * @example
   * ```ts
   * type Row = Parameters<NonNullable<BooleanFieldBuilder[typeof FIELD_ROW]>>[0]
   * ```
   */
  declare readonly [FIELD_ROW]?: (row: Row) => void

  /**
   * @param name - Record key that holds the field value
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
   * The record key for this field’s value.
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
   * @param options - Options that override the current field settings
   *
   * @example
   * ```ts
   * const isPaid = fields.boolean('isPaid').configure({ summaryVariant: 'badge' })
   * ```
   */
  configure<NextRow = Row>(options: BooleanFieldOptions): BooleanFieldBuilder<Name, NextRow> {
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
   * Build the field node with the requested role or its fallback and the
   * variant selected for that role.
   *
   * @param options - Requested role and optional fallback role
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
   * Normalize the record’s field value using the remapper registered for the
   * node’s role.
   *
   * @param row - The record to read the value from
   * @param node - Field node returned by `NODE_FOR`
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
