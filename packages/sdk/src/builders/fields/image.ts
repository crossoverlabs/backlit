/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Prettify } from '@poppinss/types'
import type { FieldRole, ImageAltValue, ImageDisplayVariant, ImageField } from '@backlit/contract'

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
 * The configuration accepted by an image field. A link is separate from its
 * display and is authored through the `linkTo` builder.
 */
export type ImageFieldOptions<Row = unknown> = Prettify<
  ConditionableOptions<
    Partial<Omit<ImageField, 'kind' | 'name' | 'link' | 'displayVariant'>> & {
      link?: LinkTarget<Linkable, Row>
      displayVariant?: ImageDisplayVariant
    }
  >
>

/**
 * What a per-record callback returns ([[0132]]): the alternative text of this
 * record, such as the name of the person an avatar shows.
 */
export type ImagePerRecordOptions = Partial<Pick<ImageAltValue, 'alt'>>

/**
 * Builds an image field: an image a record carries, as its URL ([[0202]]).
 * An image beside a value is a group with an image member, and the group
 * display places the image before the other members.
 */
export class ImageFieldBuilder<Name extends string = string, Row = unknown>
  implements Nodeable<ImageField>, FieldBuilderContract<Name, string, Row>
{
  #name: Name
  #options: ImageFieldOptions<Row>

  /** The per-record configuration callbacks, in the order they were configured. */
  #perRecord: ((row: Row) => ImagePerRecordOptions | undefined)[]

  declare readonly [FIELD_VALUE]?: string

  declare readonly [FIELD_ROW]?: (row: Row) => void

  constructor(
    name: Name,
    options: ImageFieldOptions<Row> = {},
    perRecord: ((row: Row) => ImagePerRecordOptions | undefined)[] = []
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
   * An object is static and travels on the node. A callback is read per
   * record, and what it returns travels with each value ([[0132]]).
   */
  configure<R = Row>(options: ImageFieldOptions<R>): ImageFieldBuilder<Name, R>
  configure<R = Row>(
    perRecord: (row: R) => ImagePerRecordOptions | undefined
  ): ImageFieldBuilder<Name, R>
  configure(
    options: ImageFieldOptions<Row> | ((row: Row) => ImagePerRecordOptions | undefined)
  ): ImageFieldBuilder<Name, Row> {
    if (typeof options === 'function') {
      return new ImageFieldBuilder(this.#name, { ...this.#options }, [...this.#perRecord, options])
    }

    return new ImageFieldBuilder(this.#name, { ...this.#options, ...options }, [...this.#perRecord])
  }

  /** Returns an independent copy with the same configuration. */
  clone(): ImageFieldBuilder<Name, Row> {
    return new ImageFieldBuilder(this.#name, { ...this.#options }, [...this.#perRecord])
  }

  [TO_NODE](ctx?: RequestContext) {
    const { label, link, displayVariant, reveal, enable, ...options } = this.#options

    return {
      kind: 'image',
      name: this.#name,
      ...options,
      label: label ?? '',
      ...(link !== undefined && { link: link[TO_NODE]() }),
      ...(displayVariant !== undefined && { displayVariant }),
      ...(reveal !== undefined && { reveal: reveal[TO_NODE](ctx as RequestContext) }),
      ...(enable !== undefined && { enable: enable[TO_NODE](ctx as RequestContext) }),
    } satisfies ImageField
  }

  /**
   * Builds the value for one record: the URL through the remapper registry
   * ([[0131]]), with the alternative text beside it when a callback gave one
   * ([[0132]]). The input role gets the plain URL, because a form edits the
   * URL. A field link completes on the field itself.
   */
  [VALUE_FOR](
    row: Row,
    node: ImageField,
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

    if (converted === undefined || converted === null || options.role === 'input') {
      return completeFieldLink(this.#options.link, row, converted, options.role)
    }

    const resolved: ImagePerRecordOptions = {}
    for (const perRecord of this.#perRecord) {
      Object.assign(resolved, perRecord(row))
    }

    if (resolved.alt === undefined) {
      return completeFieldLink(this.#options.link, row, converted, options.role)
    }

    const value = { value: converted as string, alt: resolved.alt } satisfies ImageAltValue
    return completeFieldLink(this.#options.link, row, value, options.role)
  }
}
