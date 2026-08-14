/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Prettify } from '@poppinss/types'

import type { FilterBase } from './base.ts'

/** A period between two dates, either end open. */
export type DateRangeFilter = Prettify<
  FilterBase & {
    kind: 'date-range'
  }
>
