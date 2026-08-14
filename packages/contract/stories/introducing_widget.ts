/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Block, Widget } from '@backlit/contract'

export type GaugeWidget = {
  kind: 'gauge'
  value: number
  maximum: number
}

declare module '@backlit/contract' {
  interface Widgets {
    gauge: GaugeWidget
  }
}

export const gauge = {
  kind: 'gauge',
  value: 72,
  maximum: 100,
} satisfies Widget

export const gaugeBlock: Block = gauge
