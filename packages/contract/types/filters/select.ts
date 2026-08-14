/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Prettify } from '@poppinss/types'

import type { Cardinality } from '../fields/base.ts'
import type { FilterBase } from './base.ts'

/** One choice a select filter offers. */
export type FilterOption = { value: string; label: string }

/** A choice from declared options, one or many. */
export type SelectFilter = Prettify<
  FilterBase & {
    kind: 'select'
    options: FilterOption[]
    cardinality?: Cardinality
  }
>
