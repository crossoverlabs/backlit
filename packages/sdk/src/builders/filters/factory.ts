/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import Macroable from '@poppinss/macroable'
import type { FilterOption, PeriodFilter } from '@backlit/contract'

import { TextFilterBuilder } from './text.ts'
import { SelectFilterBuilder } from './select.ts'
import { ToggleFilterBuilder } from './toggle.ts'
import { PeriodFilterBuilder } from './period.ts'
import { DateRangeFilterBuilder } from './date_range.ts'
import { NumberRangeFilterBuilder, type NumberRangeOptions } from './number_range.ts'

/**
 * The factory behind the `filters` export. The built-in kinds are the methods
 * below.
 *
 * It is macroable, so a host can add a builder for its own filter kind with
 * `FiltersFactory.macro('lookup', ...)` and declare the method's type through
 * `declare module '@backlit/sdk'`. Whatever it adds still has to satisfy
 * `FilterBuilderContract<Name>` — the builder carries its own parse, so a kind added
 * here is complete without touching anything else on the server.
 */
export class FiltersFactory extends Macroable {
  /**
   * Defines a text filter.
   */
  text<Name extends string>(name: Name) {
    return new TextFilterBuilder(name)
  }

  /**
   * Defines a select filter from the options its value may take. The options
   * are captured as literals, so the parsed value is the union of exactly
   * what was declared.
   */
  select<Name extends string, const Options extends readonly FilterOption[]>(
    name: Name,
    options: Options
  ) {
    return new SelectFilterBuilder(name, options)
  }

  /**
   * Defines a toggle filter.
   */
  toggle<Name extends string>(name: Name) {
    return new ToggleFilterBuilder(name)
  }

  /**
   * Defines a date-range filter.
   */
  dateRange<Name extends string>(name: Name) {
    return new DateRangeFilterBuilder(name)
  }

  /**
   * Defines a number-range filter on the scale it offers ([[0170]]).
   */
  numberRange<Name extends string>(name: Name, options: NumberRangeOptions) {
    return new NumberRangeFilterBuilder(name, options)
  }

  /**
   * Defines a period filter from the units it offers. The units are captured
   * as literals, so the parsed value is the union of exactly what was
   * declared.
   */
  period<Name extends string, const Units extends readonly PeriodFilter['units'][number][]>(
    name: Name,
    units: Units
  ) {
    return new PeriodFilterBuilder(name, units)
  }
}

/** The filter builders, and where a host's own filters are added. */
export const filters = new FiltersFactory()
