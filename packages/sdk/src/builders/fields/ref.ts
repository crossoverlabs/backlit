/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Cardinality, FieldRole, RefField } from '@backlit/contract'
import type { Prettify } from '@poppinss/types'

import type { LinkTarget } from '../link_target.ts'
import { completeFieldLink } from './field_link.ts'
import type { ConditionBuilder } from '../condition.ts'
import { SearchInputVariant } from '../search_input_variant.ts'
import { OptionsInputVariant } from '../options_input_variant.ts'
import { E_MISSING_RELATION_DISPLAY } from '../../errors.ts'
import { FIELD_NAME, FIELD_ROW, FIELD_VALUE, TO_NODE, VALUE_FOR } from '../../symbols.ts'
import type { RequestContext } from '../../request_context.ts'
import type {
  CardinalityValue,
  FieldBuilderContract,
  Linkable,
  Nodeable,
  ReportDefect,
  ConditionableOptions,
} from '../../types.ts'

/** The configuration accepted by a ref field. */
export type RefFieldOptions<
  Value = unknown,
  TargetRow = never,
  Names extends string = string,
  Row = unknown,
> = Prettify<
  ConditionableOptions<
    Partial<Omit<RefField, 'kind' | 'name' | 'display' | 'link' | 'inputVariant'>> & {
      link?: LinkTarget<Linkable, Row>
      /**
       * How the relationship displays: a field of the target resource,
       * named or given as a configured instance — a group of them
       * included. The named field renders the related record by its own
       * kind, and its callbacks read the target's record — the related
       * resource is the source of truth for a ref ([[0130]]).
       */
      display?: Names | FieldBuilderContract<string, unknown, TargetRow>
      /** How the relationship edits: a picker with a search, or a closed list ([[0154]]). */
      inputVariant?: SearchInputVariant<Value> | OptionsInputVariant<Value>
    }
  >
>

/** Gets the lookup value selected by a ref configuration. */
export type GetRefFieldValueFor<Options, Fallback = never> = Options extends {
  inputVariant: SearchInputVariant<infer Value>
}
  ? Value
  : Options extends { inputVariant: OptionsInputVariant<infer Value> }
    ? Value
    : Fallback

/** Gets the cardinality selected by a ref configuration. */
export type GetRefFieldCardinalityFor<
  Options,
  Fallback extends Cardinality = 'one',
> = Options extends { cardinality: infer Card extends Cardinality } ? Card : Fallback

/**
 * Builds a relation from this record to another resource.
 *
 * A relation reshapes and never reformats: it reads each related record
 * through the field `display` names, and that field produces the value
 * the way it does anywhere else — its own conversion, its own variant,
 * a link included. One related record gives one value; a `many` relation
 * gives one per member.
 */
export class RefFieldBuilder<
  Name extends string = string,
  Value = never,
  Card extends Cardinality = 'one',
  TargetRow = never,
  Row = unknown,
>
  implements Nodeable<RefField>, FieldBuilderContract<Name, CardinalityValue<Value, Card>, Row>
{
  #name: Name
  #to: () => unknown
  #options: RefFieldOptions<unknown, TargetRow, string, Row>

  declare readonly [FIELD_VALUE]?: CardinalityValue<Value, Card>
  declare readonly [FIELD_ROW]?: (row: Row) => void

  constructor(
    name: Name,
    to: () => unknown,
    options: RefFieldOptions<unknown, TargetRow, string, Row> = {}
  ) {
    this.#name = name
    this.#to = to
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

  /**
   * Returns a configured copy and leaves this field unchanged
   * ([[0120]]). A display given here reads the target's record, the
   * same context the factory gives ([[0130]]).
   */
  configure<
    R = Row,
    const Options extends RefFieldOptions<unknown, TargetRow, string, R> = RefFieldOptions<
      unknown,
      TargetRow,
      string,
      R
    >,
  >(
    options: Options
  ): RefFieldBuilder<
    Name,
    GetRefFieldValueFor<Options, Value>,
    GetRefFieldCardinalityFor<Options, Card>,
    TargetRow,
    R
  > {
    return new RefFieldBuilder(this.#name, this.#to, {
      ...this.#options,
      ...options,
    } as RefFieldOptions<unknown, TargetRow, string, R>) as unknown as RefFieldBuilder<
      Name,
      GetRefFieldValueFor<Options, Value>,
      GetRefFieldCardinalityFor<Options, Card>,
      TargetRow,
      R
    >
  }

  /** Returns an independent copy with the same declaration and configuration. */
  clone(): RefFieldBuilder<Name, Value, Card, TargetRow, Row> {
    return new RefFieldBuilder(this.#name, this.#to, {
      ...this.#options,
    }) as RefFieldBuilder<Name, Value, Card, TargetRow, Row>
  }

  /**
   * Resolves the display field: the named field of the target resource,
   * read through the thunk at emit for the import-cycle reason every
   * cross-resource reference is, or the configured instance as given.
   */
  #display(): FieldBuilderContract<string, unknown, never> {
    const display = this.#options.display

    if (display === undefined) {
      throw new E_MISSING_RELATION_DISPLAY([this.#name])
    }

    if (typeof display !== 'string') {
      return display
    }

    const target = this.#to() as { get(name: string): FieldBuilderContract<string, unknown, never> }
    return target.get(display)
  }

  [TO_NODE](ctx: RequestContext) {
    const {
      label,
      display: omittedDisplay,
      link,
      inputVariant,
      reveal,
      enable,
      ...options
    } = this.#options

    return {
      kind: 'ref',
      name: this.#name,
      ...options,
      label: label ?? '',
      display: this.#display()[TO_NODE](ctx),
      ...(link !== undefined && { link: link[TO_NODE]() }),
      ...(inputVariant !== undefined
        ? {
            inputVariant:
              inputVariant instanceof SearchInputVariant
                ? inputVariant[TO_NODE](ctx)
                : inputVariant[TO_NODE](),
          }
        : {}),
      ...(reveal !== undefined && { reveal: reveal[TO_NODE](ctx) }),
      ...(enable !== undefined && { enable: enable[TO_NODE](ctx) }),
    } satisfies RefField
  }

  /**
   * Builds the value for one record by delegating each related record to
   * the display field ([[0131]]). A group display reads the related
   * record as its nested record; any other display field reads its own
   * name off the related record directly.
   *
   * The input role converts to what the picker holds instead ([[0099]]):
   * each member is delegated to the lookup variant, which owns the input's
   * currency — one or many by the field's cardinality. Without a variant
   * only a stored scalar passes, because there is nothing to convert with.
   */
  [VALUE_FOR](
    row: Record<string, unknown>,
    node: RefField,
    report: ReportDefect,
    options: { role?: FieldRole } = {}
  ): unknown {
    if (!Object.hasOwn(row, this.#name)) {
      return report('the field is missing from the record')
    }

    const raw = row[this.#name]
    if (raw === null || raw === undefined) {
      return null
    }

    const many = this.#options.cardinality === 'many'
    const members = many ? raw : [raw]

    if (!Array.isArray(members)) {
      return report(`expected an array of related records, got ${typeof raw}`)
    }

    if (options.role === 'input') {
      const variant = this.#options.inputVariant
      const variantNode = node.inputVariant
      const values: unknown[] = []

      for (const member of members) {
        if (variant === undefined || variantNode === undefined) {
          if (typeof member !== 'string' && typeof member !== 'number') {
            return report(`a ref without a lookup only passes stored scalars, got ${typeof member}`)
          }

          values.push(member)
          continue
        }

        // The node was emitted from this same builder in `TO_NODE`, so the
        // two always agree; the last branch only completes the narrowing.
        const value =
          variant instanceof SearchInputVariant && variantNode.kind === 'search'
            ? variant[VALUE_FOR](member, variantNode, report)
            : variant instanceof OptionsInputVariant && variantNode.kind === 'options'
              ? variant[VALUE_FOR](member, variantNode, report)
              : report('the input variant and its node disagree')

        if (value === undefined) {
          return undefined
        }

        values.push(value)
      }

      return many ? values : values[0]
    }

    const display = this.#display()
    const values: unknown[] = []

    for (const member of members) {
      if (typeof member !== 'object' || member === null || Array.isArray(member)) {
        return report(`expected a related record, got ${typeof member}`)
      }

      const related = member as Record<string, unknown>

      const value = display[VALUE_FOR](related as never, node.display, report, options as never)

      if (value === undefined) {
        return undefined
      }

      values.push(value)
    }

    return completeFieldLink(
      this.#options.link,
      row as Row,
      many ? values : values[0],
      options.role
    )
  }
}
