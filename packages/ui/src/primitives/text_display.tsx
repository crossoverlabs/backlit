/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { TextField } from '@backlit/contract'
import { CopyButton, Indicator, INDICATOR_HUES } from '@backlit/shadcn-design-system'

import { useBacklit } from '../context.ts'
import type { FieldPrimitiveProps } from '../types.ts'
import { indicatorHueOf, isTextIndicatorValue } from '../utils.ts'

/**
 * Renders the remapped text value. A `markdown` field draws its source
 * through the blocks registry's Markdown renderer ([[0165]]). An `identifier`
 * draws in the mono font with a copy control after it, and the control
 * writes the wire value ([[0199]]). The `indicator` variant draws a mark
 * before the value ([[0200]]): the record's colour when the value carries
 * one, else the tone from the node or the value, else a hue derived from
 * the value. A `secret` draws a mask, never the value. Every other format
 * prints the string without changing it.
 */
export function TextDisplay({ field, value }: FieldPrimitiveProps<TextField>): React.ReactNode {
  const { blocks } = useBacklit()
  const Markdown = blocks.markdown
  // The value is a string, or the string with its indicator options beside
  // it, or null.
  const indicator = isTextIndicatorValue(value) ? value : undefined
  const text = indicator ? indicator.value : typeof value === 'string' ? value : ''

  if (field.format === 'markdown') {
    return Markdown ? <Markdown source={text} /> : null
  }

  if (field.format === 'secret') {
    return text === '' ? '' : '••••••••'
  }

  if (field.displayVariant === 'indicator' && text !== '') {
    const tone = indicator?.tone ?? field.tone
    const hue = tone === undefined ? indicatorHueOf(text, INDICATOR_HUES) : undefined

    return (
      <span className="inline-flex items-center gap-2" data-slot="indicator-value">
        <Indicator color={indicator?.color} tone={tone} hue={hue} />
        {text}
      </span>
    )
  }

  if (field.format === 'identifier' && text !== '') {
    return (
      <span className="inline-flex items-center gap-1 font-mono" data-slot="identifier">
        {text}
        <CopyButton value={text} />
      </span>
    )
  }

  return text
}
