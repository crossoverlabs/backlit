/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Field, FieldRole, LookupNode } from '@backlit/contract'

import type { RequestContext } from '../request_context.ts'
import { TO_NODE, VALUE_FOR } from '../symbols.ts'
import { warnOnDefect } from '../defect_reporters.ts'
import { remappers } from '../field_remappers/main.ts'
import type {
  DefectReporter,
  FieldBuilderContract,
  GetFieldRoleSelectionsFor,
  Nodeable,
  ReportDefect,
} from '../types.ts'

/**
 * Builds the lookup node: records read through a set of fields, answering one
 * search query. The definition creates one and passes it to the resolver, the same way
 * a view resolver is handed its view builder — there is no factory to import.
 *
 * The declared fields are the whole of what a lookup serves: every value is
 * remapped to what the protocol expects for its field's kind before it is
 * sent, anything on a record beyond the declared fields never travels, and
 * the field names come back out in the builder's type — which is what every
 * consumer's narrowing compiles against.
 */
export class LookupBuilder<
  Fields extends readonly FieldBuilderContract<string, unknown, never>[] = readonly FieldBuilderContract<string, unknown, never>[],
> implements Nodeable<LookupNode> {
  /** The records the search query matched, each keyed by field name. */
  #data: Record<string, unknown>[] = []

  /** The fields the records are read through, in the order they render. */
  #fields: Nodeable<Field>[] = []

  /** The role selected for each field that does not use the display role. */
  #roles: Partial<Record<string, FieldRole>> = {}

  /** Where a value that could not be remapped gets reported. */
  #onDefect: DefectReporter = warnOnDefect

  /*
   * Puts the type parameter on the instance so two builders differ by the
   * fields they declare — without it every LookupBuilder has the same shape
   * and a consumer's narrowing would compile against any lookup. Never read,
   * never assigned.
   */
  declare private readonly __fields?: Fields

  /**
   * Sets the fields the records are read through, in the order they render.
   * This replaces them, so calling it twice keeps only the second list.
   *
   * The names come back out in the builder's type, which is what a consumer's
   * display, pick and fill are checked against.
   */
  setFields<const F extends readonly FieldBuilderContract<string, unknown, never>[]>(fields: F): LookupBuilder<F> {
    this.#fields = [...fields]
    return this as unknown as LookupBuilder<F>
  }

  /**
   * Sets the records the search query matched. This replaces them, so calling it
   * twice keeps only the second list.
   */
  withData(data: Record<string, unknown>[]) {
    this.#data = data
    return this
  }

  /**
   * Selects roles for individual fields. A field left out uses the lookup's
   * display role. This replaces all previous selections.
   */
  setRoles(roles: GetFieldRoleSelectionsFor<Fields>) {
    this.#roles = roles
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
   * Builds the lookup node: each field produces its own value through
   * `VALUE_FOR` ([[0131]]), with the remapper registry as the fallback
   * for a field that does not define it.
   *
   * Only the declared fields are read, so anything else on a record is
   * ignored. A value that could not be built is left off that record and
   * reported rather than failing the answer.
   */
  [TO_NODE](ctx: RequestContext): LookupNode {
    const pairs = this.#fields.map((builder) => ({ builder, node: builder[TO_NODE](ctx) }))

    const data = this.#data.map((record, index) => {
      const values: Record<string, unknown> = {}

      for (const { builder, node } of pairs) {
        const report: ReportDefect = (reason) => {
          this.#onDefect({ index, field: node.name, kind: node.kind, value: record[node.name], reason })
          return undefined
        }

        const role = this.#roles[node.name]
        const value =
          builder[VALUE_FOR] === undefined
            ? remappers.remapField(
                node,
                record,
                record[node.name],
                role ?? 'display',
                'display',
                report
              )
            : builder[VALUE_FOR](
                record as never,
                node,
                report,
                (role === undefined ? undefined : { role }) as never
              )

        if (value !== undefined) {
          values[node.name] = value
        }
      }

      return values
    })

    return {
      kind: 'lookup',
      fields: pairs.map(({ node }) => node),
      ...(Object.keys(this.#roles).length > 0 && { roles: this.#roles }),
      data,
    } satisfies LookupNode
  }
}
