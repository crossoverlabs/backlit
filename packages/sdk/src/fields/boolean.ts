/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { BooleanField, FieldRole } from '@backlit/protocol'

import { remappers } from '../field_remappers/main.ts'
import { FIELD_NAME, TO_NODE, VALUE_FOR } from '../symbols.ts'
import type { FIELD_ROW, FIELD_VALUE } from '../symbols.ts'
import type {
  BooleanFieldOptions,
  FieldBuilderContract,
  Nodeable,
  ReportDefect,
} from '../types/main.ts'

/** Builds a boolean field: a value that is either true or false. */
export class BooleanFieldBuilder<Name extends string = string, Row = unknown>
  implements Nodeable<BooleanField>, FieldBuilderContract<Name, boolean, Row>
{
  #name: Name
  #options: BooleanFieldOptions

  declare readonly [FIELD_VALUE]?: boolean

  declare readonly [FIELD_ROW]?: (row: Row) => void

  constructor(name: Name, options: BooleanFieldOptions = {}) {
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

  [TO_NODE]() {
    const { label, ...options } = this.#options

    return {
      kind: 'boolean',
      name: this.#name,
      ...options,
      label: label ?? '',
    } satisfies BooleanField
  }

  /**
   * Builds the value for one record: the raw value converted through the
   * remapper registry, for the role the consumer selects. The role is
   * `summary` by default.
   */
  [VALUE_FOR](
    row: Row,
    node: BooleanField,
    report: ReportDefect,
    options: { role?: FieldRole } = {}
  ): unknown {
    const record = row as Record<string, unknown>

    if (!Object.hasOwn(record, this.#name)) {
      return report('the field is missing from the record')
    }

    return remappers.remapField(
      node,
      record,
      record[this.#name],
      options.role ?? 'summary',
      'summary',
      report
    )
  }
}
