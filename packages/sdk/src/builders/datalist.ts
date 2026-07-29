/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Field, DatalistNode } from '@backlit/contract'

import { TO_NODE } from '../symbols.ts'
import { warnOnDefect } from '../utils.ts'
import { fieldsRemappers, remapData } from '../fields_remapper.ts'
import type { DefectReporter, Nodeable, Remapper } from '../types.ts'

/**
 * Builds the datalist node: one record shown through the fields chosen for it.
 *
 * It is the table with its cardinality swapped, and works the same way — fields
 * describe the values, the record holds them, and every value is converted to
 * what the protocol expects for its field's kind before it is sent. A value that
 * cannot be converted is left out and reported rather than failing the block.
 */
export class DatalistBuilder implements Nodeable<DatalistNode> {
  /** The record to show, keyed by field name. */
  #data: Record<string, unknown> = {}

  /** The fields shown, in the order they are drawn. */
  #fields: Nodeable<Field>[] = []

  /** Sets of field names that read as peers. */
  #rows: string[][] = []

  /** Converts each value to what the protocol expects for its field's kind. */
  #remapper: Remapper = fieldsRemappers

  /** Where a value that could not be converted gets reported. */
  #onDefect: DefectReporter = warnOnDefect

  /**
   * Sets the fields shown, in the order they are drawn. This replaces them, so
   * calling it twice keeps only the second list.
   */
  setFields(fields: Nodeable<Field>[]) {
    this.#fields = fields
    return this
  }

  /**
   * Sets the record to show. This replaces it, so calling it twice keeps only
   * the second record.
   */
  withData(data: Record<string, unknown>) {
    this.#data = data
    return this
  }

  /**
   * Says which fields read as peers, one set per argument:
   *
   * ```ts
   * datalist().setFields(...).rows(['firstname', 'lastname'], ['email', 'phone'])
   * ```
   *
   * A field left out of every set stands on its own, which is the ordinary case.
   * This states which fields belong together and nothing about how they are
   * drawn — how many sit on a line, and where the label goes, is decided by
   * whatever draws them.
   *
   * It replaces the sets, so calling it twice keeps only the second lot.
   */
  rows(...sets: string[][]) {
    this.#rows = sets
    return this
  }

  /**
   * Changes how values are converted, for the field kinds named and no others.
   * The overrides are layered over the defaults, so every kind left out keeps
   * its standard conversion.
   */
  useRemapper(overrides: Partial<Remapper>) {
    this.#remapper = { ...fieldsRemappers, ...overrides }
    return this
  }

  /**
   * Sets what happens to a value that could not be converted. The default warns
   * on the console; a reporter may throw instead to fail loudly in development.
   */
  onDefect(reporter: DefectReporter) {
    this.#onDefect = reporter
    return this
  }

  /**
   * Builds the datalist node, converting every value to what its field
   * expects.
   *
   * Defects are reported against row zero, since there is one record and a
   * report says which record it came from.
   */
  [TO_NODE]() {
    const fields = this.#fields.map((field) => field[TO_NODE]())

    const data = remapData(
      fields,
      this.#data,
      (field, value, reason) => {
        this.#onDefect({ rowIndex: 0, key: field.key, kind: field.kind, value, reason })
      },
      this.#remapper
    )

    return {
      kind: 'datalist',
      meta: {
        fields,
        ...(this.#rows.length > 0 && { rows: this.#rows }),
      },
      data,
    } satisfies DatalistNode
  }
}

/**
 * Defines a datalist.
 */
export function datalist() {
  return new DatalistBuilder()
}
