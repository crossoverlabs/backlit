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

/** A named calendar unit to bucket by, from the declared units. */
export type PeriodFilter = Prettify<
  FilterBase & {
    kind: 'period'
    units: ('week' | 'month' | 'quarter' | 'year')[]
  }
>
