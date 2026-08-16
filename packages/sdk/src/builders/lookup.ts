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
import { TO_NODE } from '../symbols.ts'
import { warnOnDefect } from '../defect_reporters.ts'
import { remappers } from '../field_remappers/main.ts'
import type {
  DefectReporter,
  FieldBuilderContract,
  GetFieldRoleSelectionsFor,
  Nodeable,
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
  Fields extends readonly FieldBuilderContract<string>[] = readonly FieldBuilderContract<string>[],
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
  setFields<const F extends readonly FieldBuilderContract<string>[]>(fields: F): LookupBuilder<F> {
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
   * Builds the lookup node, remapping every value to what its field expects.
   *
   * Only the declared fields are read, so anything else on a record is
   * ignored. Two things count as a defect, and both leave the key off that
   * record rather than failing the answer: a field missing from the record,
   * and a value that cannot be remapped.
   */
  [TO_NODE](ctx: RequestContext): LookupNode {
    const fields = this.#fields.map((field) => field[TO_NODE](ctx))

    const data = this.#data.map((record, index) =>
      remappers.remapDisplayRecord(
        fields,
        record,
        'display',
        this.#roles,
        (field, value, reason) => {
          this.#onDefect({ index, field: field.name, kind: field.kind, value, reason })
        }
      )
    )

    return {
      kind: 'lookup',
      fields,
      ...(Object.keys(this.#roles).length > 0 && { roles: this.#roles }),
      data,
    } satisfies LookupNode
  }
}
