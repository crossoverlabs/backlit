/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Field, DatalistNode, FieldRole } from '@backlit/contract'

import type { RequestContext } from '../request_context.ts'
import { TO_NODE, VALUE_FOR } from '../symbols.ts'
import { warnOnDefect } from '../defect_reporters.ts'
import { remappers } from '../field_remappers/main.ts'
import type {
  DefectReporter,
  ExtractFieldNames,
  FieldBuilderContract,
  GetFieldRoleSelectionsFor,
  Nodeable,
  ReportDefect,
} from '../types.ts'

/**
 * Builds the datalist node: one record shown through the fields chosen for it.
 *
 * It is the table with its cardinality swapped, and works the same way — the
 * record comes first, through `datalist(record)`, so every callback the
 * fields accept knows the record type ([[0127]]), and each field produces
 * its own value through `VALUE_FOR` ([[0131]]). A value that cannot be
 * built is left out and reported rather than failing the block.
 */
export class DatalistBuilder<
  Row extends Record<string, unknown> = Record<string, unknown>,
  Fields extends readonly FieldBuilderContract<string, unknown, never>[] = readonly FieldBuilderContract<string, unknown, never>[],
> implements Nodeable<DatalistNode> {
  /** The record to show, keyed by field name. */
  #data: Row

  /** The fields shown, in the order they are drawn. */
  #fields: Nodeable<Field>[] = []

  /** Sets of field names that sit side by side. */
  #peers: ExtractFieldNames<Fields>[][] = []

  /** The role selected for each field that does not use the display role. */
  #roles: Partial<Record<string, FieldRole>> = {}

  /** Where a value that could not be built gets reported. */
  #onDefect: DefectReporter = warnOnDefect

  /** Takes the record to show. Use `datalist()` rather than constructing directly. */
  constructor(data: Row) {
    this.#data = data
  }

  /**
   * Sets the fields shown, in the order they are drawn. This replaces them, so
   * calling it twice keeps only the second list.
   */
  setFields<const SelectedFields extends readonly FieldBuilderContract<string, unknown, never>[]>(
    // The intersection is the check: each field's row must be satisfied
    // by this record, the same rule the table applies to its rows.
    fields: SelectedFields & readonly FieldBuilderContract<string, unknown, Row>[]
  ): DatalistBuilder<Row, SelectedFields> {
    this.#fields = [...fields]
    return this as unknown as DatalistBuilder<Row, SelectedFields>
  }

  /**
   * Says which fields sit side by side, one set per argument:
   *
   * ```ts
   * datalist(record).setFields(...).peers(['firstname', 'lastname'], ['email', 'phone'])
   * ```
   *
   * A field left out of every set stands on its own, which is the ordinary case.
   * This states which fields belong together and nothing about how they are
   * drawn — how many sit together, and where the label goes, is decided by
   * whatever draws them.
   *
   * It replaces the sets, so calling it twice keeps only the second lot.
   */
  peers(...sets: ExtractFieldNames<Fields>[][]) {
    this.#peers = sets
    return this
  }

  /**
   * Selects roles for individual fields. A field left out uses the datalist's
   * display role. This replaces all previous selections.
   */
  setRoles(roles: GetFieldRoleSelectionsFor<Fields>) {
    this.#roles = roles
    return this
  }

  /**
   * Sets what happens to a value that could not be built. The default warns
   * on the console; a reporter may throw instead to fail loudly in development.
   */
  onDefect(reporter: DefectReporter) {
    this.#onDefect = reporter
    return this
  }

  /**
   * Builds the datalist node: each field produces its own value through
   * `VALUE_FOR` ([[0131]]), with the remapper registry as the fallback
   * for a field that does not define it. A defect carries no index,
   * since there is one record and a report already says which field it
   * came from.
   */
  [TO_NODE](ctx: RequestContext): DatalistNode {
    const data: Record<string, unknown> = {}
    const fields = this.#fields.map((builder) => {
      const node = builder[TO_NODE](ctx)

      const report: ReportDefect = (reason) => {
        this.#onDefect({ field: node.name, kind: node.kind, value: this.#data[node.name], reason })
        return undefined
      }

      const role = this.#roles[node.name]
      const value =
        builder[VALUE_FOR] === undefined
          ? remappers.remapField(
              node,
              this.#data,
              this.#data[node.name],
              role ?? 'display',
              'display',
              report
            )
          : builder[VALUE_FOR](
              this.#data as never,
              node,
              report,
              (role === undefined ? undefined : { role }) as never
            )

      if (value !== undefined) {
        data[node.name] = value
      }

      return node
    })

    return {
      kind: 'datalist',
      fields,
      ...(Object.keys(this.#roles).length > 0 && { roles: this.#roles }),
      ...(this.#peers.length > 0 && { peers: this.#peers }),
      data,
    } satisfies DatalistNode
  }
}

/**
 * Defines a datalist from the record it shows. The record comes first so
 * its type reaches every callback the fields accept ([[0127]]).
 */
export function datalist<Row extends Record<string, unknown>>(data: Row): DatalistBuilder<Row> {
  return new DatalistBuilder(data)
}
