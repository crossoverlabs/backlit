/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Chart, Widget } from '@backlit/contract'

export type GaugeChart = {
  kind: 'gauge'
  value: number
  maximum: number
}

declare module '@backlit/contract' {
  interface Charts {
    gauge: GaugeChart
  }
}

export const gauge = {
  kind: 'gauge',
  value: 72,
  maximum: 100,
} satisfies Chart

export const gaugeWidget: Widget = { kind: 'widget', title: 'Load', chart: gauge }
