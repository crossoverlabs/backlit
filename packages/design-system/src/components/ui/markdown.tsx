/*
 * @backlit/design-system
 *
 * (c) Backlit
 *
 * A Markdown value drawn as content. coss ui has no markdown component; this
 * one follows its shape and draws through Streamdown, the renderer the chat
 * message already uses, so both read the same design tokens. It runs in
 * static mode: the source is complete, nothing streams.
 */

'use client'

import type * as React from 'react'
import { Streamdown } from 'streamdown'

import { cn } from '../../lib/utils.ts'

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

export type MarkdownProps = Omit<React.ComponentProps<'div'>, 'children'> & {
  /** The Markdown source. */
  children: string
}

export function Markdown({ className, children, ...props }: MarkdownProps): React.ReactElement {
  return (
    <div className={cn('text-sm text-foreground', className)} data-slot="markdown" {...props}>
      <Streamdown
        className="[&>*:first-child]:mt-0 [&>*:last-child]:mb-0"
        mode="static"
        remarkPlugins={REMARK_PLUGINS}
      >
        {children}
      </Streamdown>
    </div>
  )
}
