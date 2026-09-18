import type { ChartConfig } from '../components/ui/chart.tsx'

/** The number of series colour tokens in a theme: `--chart-1` to `--chart-10`. */
const CHART_COLORS = 10

/**
 * How long a chart draws its marks when it enters, in milliseconds. The bars
 * of the charts that draw with elements use the same time in their classes.
 */
export const CHART_ANIMATION_DURATION = 500

/**
 * The number of a series colour token: `3` is `--chart-3`. A chart part that
 * takes a colour takes this number and not a colour value, so that the theme
 * decides the colour.
 */
export type ChartColor = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10

/**
 * Gives the colour of a series from its index. The colour is a theme token,
 * and the eleventh series uses the first token again.
 */
export function getChartColor(index: number): string {
  return `var(--chart-${(index % CHART_COLORS) + 1})`
}

/** The value formatter of a chart that receives none: the number as text. */
export function defaultValueFormatter(value: number): string {
  return value.toString()
}

/**
 * Makes the config of the tooltip and the legend from the categories. The
 * label of a category is its name.
 */
export function getChartConfig(categories: string[]): ChartConfig {
  return Object.fromEntries(
    categories.map((category, index) => [
      category,
      { label: category, color: getChartColor(index) },
    ])
  )
}

/**
 * Gives the domain of the value axis. The axis starts at zero, unless
 * `minValue` sets the start or `autoMinValue` fits the start to the data.
 * The axis ends at the largest value, unless `maxValue` sets the end.
 */
export function getYAxisDomain(
  autoMinValue: boolean,
  minValue: number | undefined,
  maxValue: number | undefined
): [number | 'auto', number | 'auto'] {
  return [autoMinValue ? 'auto' : (minValue ?? 0), maxValue ?? 'auto']
}
