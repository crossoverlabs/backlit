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
import { defaultRemapper, remapData } from '../fields_remapper.ts'
import type { DefectReporter, Nodeable, Remapper } from '../types.ts'

/**
 * Builds the datalist node: one record shown through the fields chosen for it.
 *
 * It is the table with its cardinality swapped, and works the same way — fields
 * describe the values, the record holds them, and every value is remapped to
 * what the protocol expects for its field's kind before it is sent. A value
 * that cannot be remapped is left out and reported rather than failing the
 * block.
 */
export class DatalistBuilder implements Nodeable<DatalistNode> {
  /** The record to show, keyed by field name. */
  #data: Record<string, unknown> = {}

  /** The fields shown, in the order they are drawn. */
  #fields: Nodeable<Field>[] = []

  /** Sets of field names that sit side by side. */
  #peers: string[][] = []

  /** Remaps each value to what the protocol expects for its field's kind. */
  #remapper: Remapper = defaultRemapper

  /** Where a value that could not be remapped gets reported. */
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
   * Says which fields sit side by side, one set per argument:
   *
   * ```ts
   * datalist().setFields(...).peers(['firstname', 'lastname'], ['email', 'phone'])
   * ```
   *
   * A field left out of every set stands on its own, which is the ordinary case.
   * This states which fields belong together and nothing about how they are
   * drawn — how many sit together, and where the label goes, is decided by
   * whatever draws them.
   *
   * It replaces the sets, so calling it twice keeps only the second lot.
   */
  peers(...sets: string[][]) {
    this.#peers = sets
    return this
  }

  /**
   * Changes how values are remapped, for the field kinds named and no others.
   * The overrides are layered over the defaults, so every kind left out keeps
   * its standard remapping.
   */
  useRemapper(overrides: Partial<Remapper>) {
    this.#remapper = { ...defaultRemapper, ...overrides }
    return this
  }

  /**
   * Sets what happens to a value that could not be remapped. The default warns
   * on the console; a reporter may throw instead to fail loudly in development.
   */
  onDefect(reporter: DefectReporter) {
    this.#onDefect = reporter
    return this
  }

  /**
   * Builds the datalist node, remapping every value to what its field
   * expects. A defect carries no index, since there is one record and a
   * report already says which field it came from.
   */
  [TO_NODE]() {
    const fields = this.#fields.map((field) => field[TO_NODE]())

    const data = remapData(
      fields,
      this.#data,
      (field, value, reason) => {
        this.#onDefect({ field: field.name, kind: field.kind, value, reason })
      },
      this.#remapper
    )

    return {
      kind: 'datalist',
      fields,
      ...(this.#peers.length > 0 && { peers: this.#peers }),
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
