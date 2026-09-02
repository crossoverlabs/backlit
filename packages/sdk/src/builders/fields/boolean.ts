/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Prettify } from '@poppinss/types'
import type {
  FieldRole,
  BooleanField,
  LinkTargetAddress,
  BooleanDisplayVariant,
} from '@backlit/contract'

import { LinkTarget } from '../link_target.ts'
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
 * The configuration accepted by a boolean field. The variants come from
 * the contract, with one swap: a link is authored as its builder — the
 * address node is the wire's half, and a hand-written one does not
 * typecheck.
 */
export type BooleanFieldOptions<Row = unknown> = Prettify<
  ConditionableOptions<
    Partial<Omit<BooleanField, 'kind' | 'name' | 'displayVariant'>> & {
      displayVariant?: Exclude<BooleanDisplayVariant, LinkTargetAddress> | LinkTarget<Linkable, Row>
    }
  >
>

/** Builds a boolean field: a value that is either true or false. */
export class BooleanFieldBuilder<Name extends string = string, Row = unknown>
  implements Nodeable<BooleanField>, FieldBuilderContract<Name, boolean, Row>
{
  #name: Name
  #options: BooleanFieldOptions<Row>

  declare readonly [FIELD_VALUE]?: boolean

  declare readonly [FIELD_ROW]?: (row: Row) => void

  constructor(name: Name, options: BooleanFieldOptions<Row> = {}) {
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
  configure<R = Row>(options: BooleanFieldOptions<R>): BooleanFieldBuilder<Name, R> {
    return new BooleanFieldBuilder(this.#name, {
      ...this.#options,
      ...options,
    } as BooleanFieldOptions<R>)
  }

  /** Returns an independent copy with the same configuration. */
  clone(): BooleanFieldBuilder<Name, Row> {
    return new BooleanFieldBuilder(this.#name, { ...this.#options })
  }

  [TO_NODE](ctx?: RequestContext) {
    const { label, displayVariant, reveal, enable, ...options } = this.#options

    return {
      kind: 'boolean',
      name: this.#name,
      ...options,
      label: label ?? '',
      ...(displayVariant !== undefined
        ? {
            displayVariant:
              displayVariant instanceof LinkTarget ? displayVariant[TO_NODE]() : displayVariant,
          }
        : {}),
      ...(reveal !== undefined && { reveal: reveal[TO_NODE](ctx as RequestContext) }),
      ...(enable !== undefined && { enable: enable[TO_NODE](ctx as RequestContext) }),
    } satisfies BooleanField
  }

  /**
   * Builds the value for one record: the raw value converted through the
   * remapper registry ([[0131]]). A link variant completes on the field
   * itself ([[0132]]): the node carries the address, and the value
   * carries the converted value with the link's per-record members
   * beside it — no registry is involved.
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

    const converted = remappers.remapField(
      node,
      record,
      record[this.#name],
      options.role ?? 'display',
      'display',
      report
    )

    const variant = this.#options.displayVariant
    if (converted === undefined || converted === null || !(variant instanceof LinkTarget)) {
      return converted
    }

    const link = variant[VALUE_FOR](row, variant[TO_NODE](), report)
    if (link === undefined) {
      return converted
    }

    return { value: converted, ...link }
  }
}
