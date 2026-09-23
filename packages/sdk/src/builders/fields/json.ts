/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Prettify } from '@poppinss/types'
import type { FieldRole, JsonField, JsonValue } from '@backlit/contract'

import type { LinkTarget } from '../link_target.ts'
import { completeFieldLink } from './field_link.ts'
import type { ConditionBuilder } from '../condition.ts'
import { remappers } from '../../field_remappers/main.ts'
import type { RequestContext } from '../../request_context.ts'
import type {
  Linkable,
  Nodeable,
  ReportDefect,
  FieldBuilderContract,
  ConditionableOptions,
} from '../../types.ts'
import { FIELD_NAME, FIELD_ROW, FIELD_VALUE, TO_NODE, VALUE_FOR } from '../../symbols.ts'

/**
 * The configuration accepted by a JSON field. A link is separate from its
 * display and is authored through the `linkTo` builder.
 */
export type JsonFieldOptions<Row = unknown> = Prettify<
  ConditionableOptions<
    Partial<Omit<JsonField, 'kind' | 'name' | 'link'>> & {
      link?: LinkTarget<Linkable, Row>
    }
  >
>

/**
 * Builds a JSON field: structured data with no fixed shape ([[0201]]). The
 * record gives the value as an object or as JSON text, and the wire value is
 * the text in both cases.
 */
export class JsonFieldBuilder<Name extends string = string, Row = unknown>
  implements Nodeable<JsonField>, FieldBuilderContract<Name, JsonValue, Row>
{
  #name: Name
  #options: JsonFieldOptions<Row>

  declare readonly [FIELD_VALUE]?: JsonValue

  declare readonly [FIELD_ROW]?: (row: Row) => void

  constructor(name: Name, options: JsonFieldOptions<Row> = {}) {
    this.#name = name
    this.#options = options
  }

  get [FIELD_NAME](): Name {
    return this.#name
  }

  revealWhen<Scope>(condition: ConditionBuilder<Scope>) {
    return this.configure({ reveal: condition })
  }

  enableWhen<Scope>(condition: ConditionBuilder<Scope>) {
    return this.configure({ enable: condition })
  }

  /** Returns a configured copy and leaves this field unchanged ([[0120]]). */
  configure<R = Row>(options: JsonFieldOptions<R>): JsonFieldBuilder<Name, R> {
    return new JsonFieldBuilder(this.#name, {
      ...this.#options,
      ...options,
    } as JsonFieldOptions<R>)
  }

  /** Returns an independent copy with the same configuration. */
  clone(): JsonFieldBuilder<Name, Row> {
    return new JsonFieldBuilder(this.#name, { ...this.#options })
  }

  [TO_NODE](ctx?: RequestContext) {
    const { label, link, reveal, enable, ...options } = this.#options

    return {
      kind: 'json',
      name: this.#name,
      ...options,
      label: label ?? '',
      ...(link !== undefined && { link: link[TO_NODE]() }),
      ...(reveal !== undefined && { reveal: reveal[TO_NODE](ctx as RequestContext) }),
      ...(enable !== undefined && { enable: enable[TO_NODE](ctx as RequestContext) }),
    } satisfies JsonField
  }

  /**
   * Builds the value for one record: the raw value converted through the
   * remapper registry ([[0131]]). A field link completes on the field
   * itself ([[0132]]).
   */
  [VALUE_FOR](
    row: Row,
    node: JsonField,
    report: ReportDefect,
    options: { role?: FieldRole } = {}
  ): unknown {
    const record = row as Record<string, unknown>

    if (!Object.hasOwn(record, this.#name)) {
      return report('the field is missing from the record')
    }

    const converted = remappers.remapField(
      node,
      record,
      record[this.#name],
      options.role ?? 'display',
      'display',
      report
    )

    return completeFieldLink(this.#options.link, row, converted, options.role)
  }
}
