/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Tone } from '../../tone.ts'
import type { NumberField } from '../../fields/number.ts'
import type { Chart } from './main.ts'

/**
 * The stat of a widget ([[0172]]): one number, the field that formats it, and
 * how it changed.
 *
 * The value is a number, not a formatted string, so the renderer formats the
 * value, the prior, and the change through the field in the client's locale.
 * `delta` is always present: the renderer reads it and never infers the form
 * from the field. `absolute` is the difference drawn through the field, which
 * on a percent field is points. `percent` is the change as a percent of the
 * prior, whatever the field. A prior of zero has no percent, and the renderer
 * draws no change for it. The sign of a change is not a meaning, so the
 * author sets the tone.
 */
export type Stat = {
  value: number
  /** The number field that formats the value, the prior, and the change. */
  field: NumberField
  prior?: number
  /** How the renderer states the change from the prior. */
  delta: 'percent' | 'absolute'
  /** One tone for the stat; where the colour lands is the renderer's. */
  tone?: Tone
  /** A line under the value that reads the figure: "2 need a reply". */
  description?: string
  /** An icon name beside the description. */
  descriptionIcon?: string
}

/**
 * The composed widget ([[0172]]): a context around a stat, a chart, or both.
 * The context is the widget's own data, not the chrome of its container. A
 * trend is computed from the series, a caption is its range, and both travel
 * with the node so a tile in a group, a card in a panel, and an agent that
 * reads the node all get them.
 *
 * The context is flat ([[0095]]). The stat and the chart nest, because each
 * has required members and must be unwritable without them. Like every
 * widget it is a block with no slots ([[0058]]).
 */
export type WidgetNode = {
  kind: 'widget'
  /** Names the widget. Drawn wherever the widget draws. */
  title?: string
  /** An icon name resolved by the client's registry ([[0052]]), never a glyph. */
  titleIcon?: string
  /** A neutral line under the title: what the data shows, over what window. */
  description?: string
  /** The reading of the data: a trend, a comparison. The tone colours it. */
  footnote?: string
  /** An icon name beside the footnote. */
  footnoteIcon?: string
  /** One tone for the footnote; where the colour lands is the renderer's. */
  footnoteTone?: Tone
  /** A muted line under the footnote: the range, an exclusion. */
  caption?: string
  /** The figure: a number and how to read it. */
  stat?: Stat
  /** The shape: one of the chart kinds, with its fields, its data, and its options. */
  chart?: Chart
}
