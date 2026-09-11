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

/**
 * A number between two ends, either end open ([[0170]]). The URL value is
 * `<from>..<to>`, the date range's spelling. `min` and `max` are the scale
 * the slider draws and the bounds the parse keeps a value inside; `step` is
 * the distance a thumb moves, one when absent.
 */
export type NumberRangeFilter = Prettify<
  FilterBase & {
    kind: 'number-range'
    min: number
    max: number
    step?: number
  }
>
