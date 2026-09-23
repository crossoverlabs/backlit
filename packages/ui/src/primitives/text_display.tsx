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
import { CopyButton } from '@backlit/shadcn-design-system'

import { useBacklit } from '../context.ts'
import type { FieldPrimitiveProps } from '../types.ts'

/**
 * Renders the remapped text value. A `markdown` field draws its source
 * through the blocks registry's Markdown renderer ([[0165]]). An `identifier`
 * draws in the mono font with a copy control after it, and the control
 * writes the wire value ([[0199]]). Every other format prints the string
 * without changing it.
 */
export function TextDisplay({ field, value }: FieldPrimitiveProps<TextField>): React.ReactNode {
  const { blocks } = useBacklit()
  const Markdown = blocks.markdown
  // The remapper gives a string or null, never another shape.
  const text = typeof value === 'string' ? value : ''

  if (field.format === 'markdown') {
    return Markdown ? <Markdown source={text} /> : null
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
