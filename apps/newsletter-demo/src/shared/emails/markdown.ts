import { createElement } from 'react'
import { Markdown, type MarkdownProps } from 'react-email'
import { renderToStaticMarkup } from 'react-dom/server'

/** The styles of the element that contains the rendered Markdown. */
const containerStyles: NonNullable<MarkdownProps['markdownContainerStyles']> = {
  color: '#43454B',
  fontFamily: 'Inter, system-ui, Arial, sans-serif',
  fontSize: '16px',
  lineHeight: '1.5',
  maxWidth: '420px',
  textAlign: 'left',
}

/** The styles of each Markdown element. An email has no style sheet for them. */
const elementStyles: NonNullable<MarkdownProps['markdownCustomStyles']> = {
  h1: {
    color: '#14171E',
    fontSize: '24px',
    fontWeight: 600,
    lineHeight: '1.3',
    margin: '0 0 24px',
  },
  h2: {
    color: '#14171E',
    fontSize: '20px',
    fontWeight: 600,
    lineHeight: '1.3',
    margin: '32px 0 16px',
  },
  h3: {
    color: '#14171E',
    fontSize: '18px',
    fontWeight: 600,
    lineHeight: '1.5',
    margin: '24px 0 12px',
  },
  p: {
    fontSize: '16px',
    fontWeight: 420,
    letterSpacing: '-0.048px',
    lineHeight: '1.5',
    margin: '0 0 24px',
  },
  li: { fontSize: '16px', lineHeight: '1.5', margin: '0 0 8px' },
  ul: { paddingLeft: '24px', margin: '0 0 24px' },
  ol: { paddingLeft: '24px', margin: '0 0 24px' },
  link: { color: '#14171E', textDecoration: 'underline' },
  image: { maxWidth: '100%', height: 'auto' },
  hr: { border: 'none', borderTop: '1px solid #E4E4E7', margin: '32px 0' },
}

/**
 * Returns the HTML of a Markdown body, with the styles inline. This is the only
 * render at the time of a send. The shell around the body is built earlier.
 *
 * This file has no JSX, because the server and the worker also read it.
 */
export function renderMarkdown(body: string) {
  return renderToStaticMarkup(
    createElement(Markdown, {
      markdownContainerStyles: containerStyles,
      markdownCustomStyles: elementStyles,
      children: body,
    })
  )
}
