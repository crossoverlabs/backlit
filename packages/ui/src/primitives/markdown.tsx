/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { Streamdown } from 'streamdown'
import { cn } from '@backlit/shadcn-design-system'

/** The part of a remark syntax tree node this file reads. */
type SyntaxNode = { type: string; children?: SyntaxNode[] }

/**
 * Raw HTML inside the source is not rendered ([[0165]]). Streamdown draws a
 * safe subset of it by default; this plugin turns every HTML node into text
 * before that, so `<b>raw</b>` shows as the characters the author typed. A
 * code block is a code node, not an HTML node, and keeps its content.
 */
function literalHtml() {
  return (tree: SyntaxNode): void => {
    const walk = (node: SyntaxNode): void => {
      if (node.type === 'html') {
        node.type = 'text'
      }
      node.children?.forEach(walk)
    }
    walk(tree)
  }
}

const REMARK_PLUGINS = [literalHtml]

/**
 * The built-in Markdown renderer ([[0165]]): the `blocks.markdown` entry
 * when neither an extension nor the host supplied one.
 *
 * It draws through Streamdown in static mode, because the source is complete
 * and nothing streams. The renderer held this through the design system
 * before. The design system draws markdown for editing, not for reading, so
 * the reader lives here.
 */
export function BuiltinMarkdown({
  source,
  className,
}: {
  source: string
  className?: string | undefined
}): React.ReactElement {
  return (
    <div className={cn('text-sm text-foreground', className)} data-slot="markdown">
      <Streamdown
        className="[&>*:first-child]:mt-0 [&>*:last-child]:mb-0"
        mode="static"
        remarkPlugins={REMARK_PLUGINS}
      >
        {source}
      </Streamdown>
    </div>
  )
}
