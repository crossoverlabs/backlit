/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * A tiny inline line graph ([[0172]]): the shape behind a figure. It draws no
 * axis, no tooltip, and no legend, so it formats nothing and takes raw values
 * with no field. `label` names the window the values cover, "Last 30 days".
 * It nests so a label with no values cannot be written at all ([[0029]]).
 */
export type SparklineChart = {
  kind: 'sparkline'
  values: number[]
  label?: string
}
