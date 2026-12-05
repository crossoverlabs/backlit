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

/** Builds a boolean field: a value that is either true or false. */
export class BooleanFieldBuilder<Name extends string = string, Row = unknown>
  extends FieldBuilder
  implements FieldBuilderContract<Name, boolean, Row>
{
  #name: Name
  #options: BooleanFieldOptions

  declare readonly [FIELD_VALUE]?: boolean

  declare readonly [FIELD_ROW]?: (row: Row) => void

  constructor(name: Name, options: BooleanFieldOptions = {}) {
    super()
    this.#name = name
    this.#options = options
  }

  get [FIELD_NAME](): Name {
    return this.#name
  }

  /** Returns a configured copy and leaves this field unchanged. */
  configure<R = Row>(options: BooleanFieldOptions): BooleanFieldBuilder<Name, R> {
    return new BooleanFieldBuilder(this.#name, { ...this.#options, ...options })
  }

  /** Returns an independent copy with the same configuration. */
  clone(): BooleanFieldBuilder<Name, Row> {
    return new BooleanFieldBuilder(this.#name, { ...this.#options })
  }

  /**
   * Builds the node in the role that the block asks for, or in its fallback
   * role. The node carries the role that was used, and the variant of the
   * field for that role.
   */
  [NODE_FOR](options: FieldNodeOptions): BooleanField {
    const { label, description } = this.#options

    return {
      kind: 'boolean',
      name: this.#name,
      label: label ?? '',
      ...(description !== undefined && { description }),
      ...this.resolveRoleAndVariant('boolean', this.#name, options, this.#options),
    } as BooleanField
  }

  /**
   * Builds the value for one record: the raw value converted through the
   * remapper registry, for the role of the node.
   */
  [VALUE_FOR](row: Row, node: BooleanField, report: ReportDefect): unknown {
    const record = row as Record<string, unknown>

    if (!Object.hasOwn(record, this.#name)) {
      return report('the field is missing from the record')
    }

    return remappers.remapField(node, record, record[this.#name], report)
  }
}
