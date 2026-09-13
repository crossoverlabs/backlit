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

import { useBacklit } from '../context.ts'
import type { FieldPrimitiveProps } from '../types.ts'

/**
 * Renders the remapped text value. A `markdown` field draws its source
 * through the blocks registry's Markdown renderer ([[0165]]); every other format
 * prints the string without changing it.
 */
export function TextDisplay({ field, value }: FieldPrimitiveProps<TextField>): React.ReactNode {
  const { blocks } = useBacklit()
  const Markdown = blocks.markdown
  const text = value === null || value === undefined ? '' : String(value)

  if (field.format === 'markdown') {
    return Markdown ? <Markdown source={text} /> : null
  }

  return text
}
