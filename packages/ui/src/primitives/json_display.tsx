/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { CodeBlock } from '@backlit/shadcn-design-system'

import type { FieldPrimitiveProps } from '../types.ts'

/**
 * The text a code block shows for JSON text: pretty-printed with an indent of
 * two when it parses, and the text as it is when it does not. A payload that
 * a provider sent broken is still worth reading.
 */
function layOut(text: string): string {
  try {
    return JSON.stringify(JSON.parse(text), null, 2)
  } catch {
    return text
  }
}

/**
 * Renders a JSON field in a code block ([[0201]]). The wire value is the JSON
 * text, so the layout is made here and the indentation is the renderer's. A
 * value that was never set renders as empty.
 *
 * Code reads from the start of its lines wherever it is drawn, so the block
 * sets its own alignment and does not take the one of its container.
 */
export function JsonDisplay({ value }: FieldPrimitiveProps): React.ReactNode {
  if (typeof value !== 'string') {
    return ''
  }

  return <CodeBlock className="text-start">{layOut(value)}</CodeBlock>
}
