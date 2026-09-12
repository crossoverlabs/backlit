/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Chart, NumberField, Stat, Tone, WidgetNode } from '@backlit/contract'

import { TO_NODE, VALUE_FOR } from '../../symbols.ts'
import { warnOnDefect } from '../../defect_reporters.ts'
import type { NumberFieldBuilder } from '../fields/number.ts'
import type { RequestContext } from '../../request_context.ts'
import {
  E_STAT_CURRENCY_WITHOUT_CODE,
  E_STAT_FIELD_NOT_NUMBER,
  E_WIDGET_EMPTY,
} from '../../errors.ts'
import type { DefectReporter, Nodeable, ReportDefect } from '../../types.ts'

/**
 * The stat as the author writes it ([[0172]]): the stat on the wire, with
 * the field as a builder and the delta optional. `value` and `field` are
 * required, since a stat draws as neither without both.
 */
export type StatInput = {
  value: number
  field: NumberFieldBuilder<string, never>
  prior?: number
  delta?: Stat['delta']
  tone?: Tone
  description?: string
  descriptionIcon?: string
}

/**
 * Builds the widget node ([[0172]]): a context around a stat, a chart, or
 * both. Everything goes through setters, the panel's shape, and where the
 * renderer puts each value is the renderer's decision.
 *
 * A widget has no slots, so it converts to its node directly and nothing can
 * be put inside it.
 */
export class WidgetBuilder implements Nodeable<WidgetNode> {
  /** Names the widget. */
  #title: string | undefined

  /** An icon name beside the title. */
  #titleIcon: string | undefined

  /** A neutral line under the title. */
  #description: string | undefined

  /** The reading of the data: a trend, a comparison. */
  #footnote: string | undefined

  /** An icon name beside the footnote. */
  #footnoteIcon: string | undefined

  /** The meaning the footnote's colour conveys. */
  #footnoteTone: Tone | undefined

  /** A muted line under the footnote. */
  #caption: string | undefined

  /** The figure, as the author wrote it. */
  #stat: StatInput | undefined

  /** The shape: a chart builder of any kind. */
  #chart: Nodeable<Chart> | undefined

  /** Where a value that could not be remapped gets reported. */
  #onDefect: DefectReporter = warnOnDefect

  /**
   * Names the widget, with an optional icon beside the name.
   */
  setTitle(text: string, options: { icon?: string } = {}) {
    this.#title = text
    this.#titleIcon = options.icon
    return this
  }

  /**
   * Sets the neutral line under the title: what the data shows, over what
   * window.
   */
  setDescription(text: string) {
    this.#description = text
    return this
  }

  /**
   * Sets the reading of the data — a trend, a comparison — with an optional
   * icon beside it. The tone is a meaning and the theme picks the colour.
   */
  setFootnote(text: string, options: { icon?: string; tone?: Tone } = {}) {
    this.#footnote = text
    this.#footnoteIcon = options.icon
    this.#footnoteTone = options.tone
    return this
  }

  /**
   * Sets the muted line under the footnote: the range, an exclusion.
   */
  setCaption(text: string) {
    this.#caption = text
    return this
  }

  /**
   * Sets the figure: a number, the number field that formats it, and how it
   * changed. The field is the one that draws the column elsewhere, so the
   * value reads the same in every place. This replaces the stat.
   */
  setStat(stat: StatInput) {
    this.#stat = stat
    return this
  }

  /**
   * Sets the shape: a chart of any kind, from `charts.*` or a host's own
   * builder. The chart draws inside the widget, under the stat when both are
   * set. This replaces the chart.
   */
  setChart(chart: Nodeable<Chart>) {
    this.#chart = chart
    return this
  }

  /**
   * Sets what happens to a value that could not be remapped. The default
   * warns on the console; a reporter may throw instead to fail loudly in
   * development.
   */
  onDefect(reporter: DefectReporter) {
    this.#onDefect = reporter
    return this
  }

  /**
   * Runs one number through the field's remapper, the way a row's value
   * runs through it ([[0131]]), so a numeric string coerces and a bad value
   * reports a defect. A result that is not a plain number — a link wrap, a
   * per-record currency — is a defect too, and the input stands.
   */
  #remap(
    field: NumberFieldBuilder<string, never>,
    node: NumberField,
    member: 'value' | 'prior',
    value: number
  ): number {
    const report: ReportDefect = (reason) => {
      this.#onDefect({ index: 0, field: node.name, kind: node.kind, value, reason })
      return undefined
    }

    const remapped = field[VALUE_FOR]({ [node.name]: value } as never, node, report)
    if (typeof remapped === 'number') {
      return remapped
    }

    if (remapped !== undefined) {
      report(`the stat ${member} must be a plain number`)
    }

    return value
  }

  /**
   * Builds the stat on the wire from what the author wrote. The field must
   * be a number field, and a currency must carry its code, both checked
   * here so a wrong widget fails when the page is opened in development.
   */
  #buildStat(stat: StatInput, ctx: RequestContext | undefined): Stat {
    const node = stat.field[TO_NODE](ctx as RequestContext)
    if (node.kind !== 'number') {
      throw new E_STAT_FIELD_NOT_NUMBER([node.name, node.kind])
    }

    if (node.format === 'currency' && node.currency === undefined) {
      throw new E_STAT_CURRENCY_WITHOUT_CODE([node.name])
    }

    return {
      value: this.#remap(stat.field, node, 'value', stat.value),
      field: node,
      ...(stat.prior !== undefined && {
        prior: this.#remap(stat.field, node, 'prior', stat.prior),
      }),
      delta: stat.delta ?? 'absolute',
      ...(stat.tone !== undefined && { tone: stat.tone }),
      ...(stat.description !== undefined && { description: stat.description }),
      ...(stat.descriptionIcon !== undefined && { descriptionIcon: stat.descriptionIcon }),
    }
  }

  /**
   * Builds the widget node. Everything never set is left off entirely. A
   * widget with neither a stat nor a chart is refused, since a context alone
   * frames nothing.
   */
  [TO_NODE](ctx?: RequestContext): WidgetNode {
    if (this.#stat === undefined && this.#chart === undefined) {
      throw new E_WIDGET_EMPTY()
    }

    return {
      kind: 'widget',
      ...(this.#title !== undefined && { title: this.#title }),
      ...(this.#titleIcon !== undefined && { titleIcon: this.#titleIcon }),
      ...(this.#description !== undefined && { description: this.#description }),
      ...(this.#footnote !== undefined && { footnote: this.#footnote }),
      ...(this.#footnoteIcon !== undefined && { footnoteIcon: this.#footnoteIcon }),
      ...(this.#footnoteTone !== undefined && { footnoteTone: this.#footnoteTone }),
      ...(this.#caption !== undefined && { caption: this.#caption }),
      ...(this.#stat !== undefined && { stat: this.#buildStat(this.#stat, ctx) }),
      ...(this.#chart !== undefined && { chart: this.#chart[TO_NODE](ctx as RequestContext) }),
    } satisfies WidgetNode
  }
}

/**
 * Defines a widget.
 */
export function widget() {
  return new WidgetBuilder()
}
