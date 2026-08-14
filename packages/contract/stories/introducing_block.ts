/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Block } from '@backlit/contract'

export type ChartBlock = {
  kind: 'chart'
  series: number[]
}

declare module '@backlit/contract' {
  interface Blocks {
    chart: ChartBlock
  }
}

export const chart = {
  kind: 'chart',
  series: [12, 18, 9],
} satisfies Block
