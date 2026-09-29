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
 * Rounds a value up at its first digit: 375,438 becomes 400,000 and 95,000
 * becomes 100,000. The value axis ends at a round value above the largest
 * value, and that round value is its longest label.
 */
function roundUpAtFirstDigit(value: number): number {
  const magnitude = Math.abs(value)
  if (magnitude < 1) {
    return value
  }
  const step = 10 ** Math.floor(Math.log10(magnitude))
  return Math.sign(value) * Math.ceil(magnitude / step) * step
}

let measureContext: CanvasRenderingContext2D | null | undefined

/**
 * Gives the width of the value axis: the widest tick label, plus the space
 * between the label and the plot.
 *
 * Recharts can measure its tick labels itself, but it measures them once, and
 * a label that is drawn later in a wider form is cut off at the start. This
 * measures the labels in the font of the page, with a canvas, before the
 * chart draws. It gives `undefined` when there is no page, and the axis then
 * measures itself.
 */
export function getYAxisWidth(
  data: Record<string, unknown>[],
  categories: string[],
  valueFormatter: (value: number) => string,
  domain: [number | 'auto', number | 'auto']
): number | undefined {
  if (typeof document === 'undefined') {
    return undefined
  }
  measureContext ??= document.createElement('canvas').getContext('2d')
  if (measureContext === null) {
    return undefined
  }

  const values = data.flatMap((row) =>
    categories.map((category) => row[category]).filter((value) => typeof value === 'number')
  )
  const ends = [...values, ...domain.filter((end) => typeof end === 'number')]
  const largest = ends.length === 0 ? 0 : Math.max(...ends)
  const smallest = ends.length === 0 ? 0 : Math.min(...ends)
  const labels = [largest, smallest].map((value) => valueFormatter(roundUpAtFirstDigit(value)))

  measureContext.font = `12px ${getComputedStyle(document.body).fontFamily}`
  const widest = Math.max(...labels.map((label) => measureContext?.measureText(label).width ?? 0))

  // Recharts draws the label 8px from the plot: a tick of 6px and a margin of 2px.
  return Math.ceil(widest) + 8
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
