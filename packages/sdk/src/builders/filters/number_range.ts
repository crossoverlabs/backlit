/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { NumberRangeFilter } from '@backlit/contract'

import { E_INVALID_NUMBER_RANGE } from '../../errors.ts'
import type { FilterBuilderContract, Nodeable } from '../../types.ts'
import { FILTER_NAME, FILTER_VALUE, PARSE, STRINGIFY, TO_NODE } from '../../symbols.ts'

/**
 * Reads one end of a range: a plain decimal number, or `undefined` when the
 * text is not one. The pattern keeps exponents, hex, and whitespace out, so
 * only what a number input writes comes back.
 */
function parseNumber(text: string): number | undefined {
  if (!/^-?\d+(\.\d+)?$/.test(text)) {
    return undefined
  }

  const number = Number(text)
  return Number.isFinite(number) ? number : undefined
}

/** The scale a number range declares ([[0170]]). */
export type NumberRangeOptions = {
  min: number
  max: number
  step?: number
}

/**
 * Builds a number-range filter ([[0170]]): a number between two ends, either
 * end open, on a declared scale. It parses to `{ from, to }` with at least
 * one end set, each inside the bounds.
 */
export class NumberRangeFilterBuilder<Name extends string = string>
  implements
    Nodeable<NumberRangeFilter>,
    FilterBuilderContract<Name, { from?: number; to?: number }>
{
  /** The filter's name, which is its key in the owning zone's URL namespace. */
  #name: Name

  /*
   * Puts the kind's parsed value on the instance type, so whatever reads this
   * filter's value reads the range. Never assigned, never read.
   */
  declare readonly [FILTER_VALUE]?: { from?: number; to?: number }

  /** The scale: the two bounds and the distance a thumb moves. */
  #options: NumberRangeOptions

  /** The label the control shows. */
  #label: string | undefined

  /**
   * Takes the filter's name and its scale. A scale with `min` at or above
   * `max`, or a `step` at or below zero, is refused here, once, when the
   * module declaring the filter loads.
   */
  constructor(name: Name, options: NumberRangeOptions) {
    if (!(options.min < options.max)) {
      throw new E_INVALID_NUMBER_RANGE([name, 'min must be below max'])
    }

    if (options.step !== undefined && !(options.step > 0)) {
      throw new E_INVALID_NUMBER_RANGE([name, 'step must be above zero'])
    }

    this.#name = name
    this.#options = options
  }

  /**
   * The filter's name, exposed under a symbol so a declaration can be read by
   * name without that name colliding with anything on the node.
   */
  get [FILTER_NAME](): Name {
    return this.#name
  }

  /**
   * Sets the label the control shows.
   */
  setLabel(text: string) {
    this.#label = text
    return this
  }

  /**
   * Parses the raw URL value. The range is one value, written `<from>..<to>`
   * with each side a plain decimal number — `..500000` and `1000000..` leave
   * one end open. That written form is the contract with the client, which
   * encodes what its control holds the same way.
   *
   * The whole value is dropped when either written side is not a number,
   * when both sides are empty, when the ends are in the wrong order, and
   * when a side is outside the declared bounds — half a range the author
   * never asked for is worse than none.
   */
  [PARSE](raw: unknown): { from?: number; to?: number } | undefined {
    if (typeof raw !== 'string') {
      return undefined
    }

    const sides = raw.trim().split('..')

    if (sides.length !== 2) {
      return undefined
    }

    // The defaults never apply — the length was just checked — they only say
    // so where the compiler can read it.
    const [start = '', end = ''] = sides
    const from = start === '' ? undefined : parseNumber(start)
    const to = end === '' ? undefined : parseNumber(end)

    // A written side that did not parse poisons the value; a side left open
    // does not. Telling the two apart is what the emptiness checks are for.
    if (start !== '' && from === undefined) {
      return undefined
    }

    if (end !== '' && to === undefined) {
      return undefined
    }

    if (from === undefined && to === undefined) {
      return undefined
    }

    if (from !== undefined && to !== undefined && from > to) {
      return undefined
    }

    const { min, max } = this.#options
    if (
      (from !== undefined && (from < min || from > max)) ||
      (to !== undefined && (to < min || to > max))
    ) {
      return undefined
    }

    return {
      ...(from !== undefined ? { from } : {}),
      ...(to !== undefined ? { to } : {}),
    }
  }

  /**
   * Writes the range as `<from>..<to>` with an open end empty, the form the
   * parse reads. Both ends open is no range, so it writes nothing.
   */
  [STRINGIFY](value: { from?: number; to?: number }): string {
    if (value.from === undefined && value.to === undefined) {
      return ''
    }

    return `${value.from ?? ''}..${value.to ?? ''}`
  }

  /**
   * Builds the filter node. A filter with no label gets an empty one, and the
   * step is left off entirely when it was never set.
   */
  [TO_NODE]() {
    const { min, max, step } = this.#options

    return {
      kind: 'number-range',
      name: this.#name,
      label: this.#label ?? '',
      min,
      max,
      ...(step !== undefined ? { step } : {}),
    } satisfies NumberRangeFilter
  }
}
