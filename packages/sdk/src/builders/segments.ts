/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { SegmentsNode, Tone } from '@backlit/contract'

import { TO_NODE } from '../symbols.ts'
import { toStateAddress } from '../utils.ts'
import type { FilterBar } from '../filter_bar.ts'
import type { RequestContext } from '../request_context.ts'
import {
  E_SEGMENTS_MANY,
  E_SEGMENTS_NOT_SELECT,
  E_SEGMENTS_ONE_FILTER,
  E_SEGMENTS_RESERVED_ALL,
} from '../errors.ts'
import type { ExtractFilterValue, FilterBuilderContract, Nodeable, StateBinding } from '../types.ts'

/**
 * A declaration a segments block accepts: exactly one filter whose parsed
 * value is one string. A select of cardinality `many` parses to an array
 * and does not fit; a text filter fits here and is refused at produce.
 */
export type SegmentableFilters = readonly [FilterBuilderContract<string, string>]

/**
 * The per-request data a segments block carries ([[0168]]), keyed by option
 * value or `all` for the empty segment. `counts` draws a number beside each
 * segment; `tones` says what each number means ([[0053]]), so it reads the way
 * the value reads elsewhere; `labels` replaces an option's label or the "All"
 * text.
 */
export type SegmentsOptions<Value extends string> = {
  counts?: Partial<Record<Value | 'all', number>>
  tones?: Partial<Record<Value | 'all', Tone>>
  labels?: Partial<Record<Value | 'all', string>>
}

/**
 * Builds a segments block: one select filter drawn as a row of buttons
 * ([[0168]]). It holds the binding of a declaration with one filter and the
 * per-request counts and labels; the node is built at resolve, when the
 * context supplies the address, the way the bar's node is.
 */
export class SegmentsBuilder<
  Filters extends SegmentableFilters = SegmentableFilters,
> implements Nodeable<SegmentsNode> {
  /** The binding whose one filter this block draws. */
  #binding: StateBinding<FilterBar<Filters>>

  /** The counts and labels of this request. */
  #options: SegmentsOptions<ExtractFilterValue<Filters[0]> & string>

  constructor(
    binding: StateBinding<FilterBar<Filters>>,
    options: SegmentsOptions<ExtractFilterValue<Filters[0]> & string> = {}
  ) {
    this.#binding = binding
    this.#options = options
  }

  /**
   * Builds the node. The declaration is checked here, because a filter's
   * node is what says its kind and cardinality: one filter, a select, one
   * value, and no option valued `all`. Anything else is invalid structure
   * and throws ([[0029]]).
   */
  [TO_NODE](ctx: RequestContext): SegmentsNode {
    const declared = this.#binding.atom.list()

    if (declared.length !== 1) {
      throw new E_SEGMENTS_ONE_FILTER([declared.length])
    }

    const filter = declared[0]![TO_NODE](ctx)

    if (filter.kind !== 'select') {
      throw new E_SEGMENTS_NOT_SELECT([filter.name, filter.kind])
    }

    if (filter.cardinality === 'many') {
      throw new E_SEGMENTS_MANY([filter.name])
    }

    if (filter.options.some((option) => option.value === 'all')) {
      throw new E_SEGMENTS_RESERVED_ALL([filter.name])
    }

    const { counts, tones, labels } = this.#options

    return {
      kind: 'segments',
      ...toStateAddress(this.#binding, ctx),
      filter,
      ...(counts !== undefined && { counts: counts as Record<string, number> }),
      ...(tones !== undefined && { tones: tones as Record<string, Tone> }),
      ...(labels !== undefined && { labels: labels as Record<string, string> }),
    }
  }
}

/**
 * Defines a segments block from the binding of a one-filter declaration —
 * `segments(view.state.status, { counts, labels })`.
 */
export function segments<const Filters extends SegmentableFilters>(
  binding: StateBinding<FilterBar<Filters>>,
  options?: SegmentsOptions<ExtractFilterValue<Filters[0]> & string>
) {
  return new SegmentsBuilder<Filters>(binding, options)
}
