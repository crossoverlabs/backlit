/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Prettify } from '@poppinss/types'

import type { Filter, FilterBase } from '@backlit/contract'

export type LookupFilter = Prettify<
  FilterBase & {
    kind: 'lookup'
    resource: string
    lookup: string
  }
>

declare module '@backlit/contract' {
  interface Filters {
    lookup: LookupFilter
  }
}

export const customer = {
  kind: 'lookup',
  name: 'customer',
  label: 'Customer',
  resource: 'customers',
  lookup: 'picker',
} satisfies Filter
