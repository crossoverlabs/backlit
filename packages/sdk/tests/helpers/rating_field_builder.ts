/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Field } from '@usebacklit/protocol'

import { FIELD_NAME, NODE_FOR, VALUE_FOR } from '../../src/symbols.ts'
import type { FIELD_ROW, FIELD_VALUE } from '../../src/symbols.ts'
import type { FieldBuilderContract, FieldNodeOptions, ReportDefect } from '../../src/main.ts'

/**
 * Options for the custom `rating` field.
 */
export type RatingFieldOptions = {
  label?: string
}

/**
 * Register a star rating builder through a `FieldsFactory` macro.
 *
 * Adding `rating` to the protocol’s `Fields` interface would require the
 * built-in remappers to support it. Instead, this test builder constructs
 * the node and value itself and casts the node to `Field`.
 */
export class RatingFieldBuilder<
  Name extends string = string,
  Row = unknown,
> implements FieldBuilderContract<Name, number, Row> {
  #name: Name
  #options: RatingFieldOptions

  declare readonly [FIELD_VALUE]?: number
  declare readonly [FIELD_ROW]?: (row: Row) => void

  constructor(name: Name, options: RatingFieldOptions = {}) {
    this.#name = name
    this.#options = options
  }

  get [FIELD_NAME](): Name {
    return this.#name
  }

  [NODE_FOR](options: FieldNodeOptions): Field {
    const node = {
      kind: 'rating',
      name: this.#name,
      label: this.#options.label,
      role: options.role,
      variant: 'stars',
    }
    return node as unknown as Field
  }

  [VALUE_FOR](record: Row, _node: Field, report: ReportDefect): unknown {
    const value = (record as Record<string, unknown>)[this.#name]
    if (typeof value !== 'number') {
      return report(`The rating "${this.#name}" is not a number`)
    }

    return Math.round(value)
  }
}
