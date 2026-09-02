/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  CurrencyDisplayVariant,
  CurrencyDisplayVariantValue,
  FieldRole,
  LinkTargetAddress,
  NumberDisplayVariant,
  NumberField,
} from '@backlit/contract'
import type { Prettify } from '@poppinss/types'

import { LinkTarget } from '../link_target.ts'
import type { ConditionBuilder } from '../condition.ts'
import type { RequestContext } from '../../request_context.ts'
import { remappers } from '../../field_remappers/main.ts'
import type {
  FieldBuilderContract,
  Linkable,
  Nodeable,
  ReportDefect,
  ConditionableOptions,
} from '../../types.ts'
import { FIELD_NAME, FIELD_ROW, FIELD_VALUE, TO_NODE, VALUE_FOR } from '../../symbols.ts'

/**
 * The configuration accepted by a number field. The variants come from
 * the contract, with one swap: a link is authored as its builder — the
 * address node is the wire's half, and a hand-written one does not
 * typecheck.
 */
export type NumberFieldOptions<Row = unknown> = Prettify<
  ConditionableOptions<
    Partial<Omit<NumberField, 'kind' | 'name' | 'displayVariant'>> & {
      displayVariant?: Exclude<NumberDisplayVariant, LinkTargetAddress> | LinkTarget<Linkable, Row>
    }
  >
>

/**
 * Builds a number field: a value shown as a number.
 *
 * The field is one encapsulated unit ([[0131]]): the same instance emits
 * its node through `TO_NODE` — the static configuration — and its value
 * per record through `VALUE_FOR`, which converts the raw value through
 * the remapper registry and resolves the variant's per-record
 * parameters from the configured callbacks.
 */
export class NumberFieldBuilder<Name extends string = string, Row = unknown>
  implements Nodeable<NumberField>, FieldBuilderContract<Name, number, Row>
{
  #name: Name
  #options: NumberFieldOptions<Row>

  /** The per-record configuration callbacks, in the order they were configured. */
  #perRecord: ((
    row: Row
  ) => { displayVariant?: Omit<CurrencyDisplayVariant, 'kind'> } | undefined)[]

  declare readonly [FIELD_VALUE]?: number

  declare readonly [FIELD_ROW]?: (row: Row) => void

  constructor(
    name: Name,
    options: NumberFieldOptions<Row> = {},
    perRecord: ((
      row: Row
    ) => { displayVariant?: Omit<CurrencyDisplayVariant, 'kind'> } | undefined)[] = []
  ) {
    this.#name = name
    this.#options = options
    this.#perRecord = perRecord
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

  /**
   * Returns a configured copy and leaves this field unchanged ([[0120]]).
   *
   * Configuration given as an object is static and travels on the node.
   * Configuration given as a callback is read per record with the record
   * the host block holds — the variant's parameters, never its kind, the
   * kind being a stable identifier — and what it returns travels with
   * each value ([[0132]]); the callback returns undefined to leave that
   * record untouched.
   */
  configure<R = Row>(options: NumberFieldOptions<R>): NumberFieldBuilder<Name, R>
  configure<R = Row>(
    perRecord: (row: R) => { displayVariant?: Omit<CurrencyDisplayVariant, 'kind'> } | undefined
  ): NumberFieldBuilder<Name, R>
  configure(
    options:
      | NumberFieldOptions<Row>
      | ((row: Row) => { displayVariant?: Omit<CurrencyDisplayVariant, 'kind'> } | undefined)
  ): NumberFieldBuilder<Name, Row> {
    if (typeof options === 'function') {
      return new NumberFieldBuilder(this.#name, { ...this.#options }, [...this.#perRecord, options])
    }

    return new NumberFieldBuilder(this.#name, { ...this.#options, ...options }, [
      ...this.#perRecord,
    ])
  }

  /** Returns an independent copy with the same configuration. */
  clone(): NumberFieldBuilder<Name, Row> {
    return new NumberFieldBuilder(this.#name, { ...this.#options }, [...this.#perRecord])
  }

  [TO_NODE](ctx?: RequestContext) {
    const { label, displayVariant, reveal, enable, ...options } = this.#options

    return {
      kind: 'number',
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
    } satisfies NumberField
  }

  /**
   * Builds the value for one record: the raw value converted through the
   * remapper registry, assembled with the variant parameters the
   * configured callbacks resolved ([[0131]], [[0132]]). A currency code
   * resolved per record rides beside the amount; a static code stays on
   * the node and the value stays a plain number.
   */
  [VALUE_FOR](
    row: Row,
    node: NumberField,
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

    if (converted === undefined || converted === null) {
      return converted as null | undefined
    }

    const amount = converted as number
    const variant = this.#options.displayVariant

    // A link completes on the field itself ([[0132]]): the node carries
    // the address, the value carries the amount with the link's
    // per-record members beside it — no registry is involved.
    if (variant instanceof LinkTarget) {
      const link = variant[VALUE_FOR](row, variant[TO_NODE](), report)
      return link === undefined ? amount : { value: amount, ...link }
    }

    let code: string | undefined
    for (const perRecord of this.#perRecord) {
      code = perRecord(row)?.displayVariant?.currency ?? code
    }

    if (code === undefined) {
      return amount
    }

    if (typeof variant !== 'object' || variant.kind !== 'currency') {
      return report('a per-record currency code needs the currency variant declared on the field')
    }

    if (!/^[A-Z]{3}$/.test(code)) {
      return report('expected an ISO 4217 currency code with three uppercase letters')
    }

    return { value: amount, currency: code } satisfies CurrencyDisplayVariantValue
  }
}
