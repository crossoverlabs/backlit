import { createElement } from 'react'
import { Markdown, type MarkdownProps } from 'react-email'
import { renderToStaticMarkup } from 'react-dom/server'

import { emailColors, emailFonts } from './tokens.ts'

const sans = emailFonts.sans.join(', ')
const serif = emailFonts.serif.join(', ')

/** The styles of the element that contains the rendered Markdown. */
const containerStyles: NonNullable<MarkdownProps['markdownContainerStyles']> = {
  color: emailColors.fg,
  fontFamily: sans,
  fontSize: '16px',
  lineHeight: '26px',
  textAlign: 'left',
}

/**
 * The styles of each Markdown element. An email has no style sheet for them.
 * The headings use the display font, and the blocks are 16 px apart, as in
 * the email preview of the application.
 */
const elementStyles: NonNullable<MarkdownProps['markdownCustomStyles']> = {
  h1: {
    color: emailColors.fg,
    fontFamily: serif,
    fontSize: '32px',
    fontWeight: 400,
    letterSpacing: '-0.015em',
    lineHeight: '38px',
    margin: '0 0 16px',
  },
  h2: {
    color: emailColors.fg,
    fontFamily: serif,
    fontSize: '26px',
    fontWeight: 400,
    letterSpacing: '-0.01em',
    lineHeight: '32px',
    margin: '24px 0 16px',
  },
  h3: {
    color: emailColors.fg,
    fontFamily: serif,
    fontSize: '20px',
    fontWeight: 400,
    lineHeight: '28px',
    margin: '24px 0 12px',
  },
  p: { fontSize: '16px', lineHeight: '26px', margin: '0 0 16px' },
  li: { fontSize: '16px', lineHeight: '26px', margin: '0 0 6px' },
  ul: { paddingLeft: '20px', margin: '0 0 16px' },
  ol: { paddingLeft: '20px', margin: '0 0 16px' },
  link: { color: emailColors.link, textDecoration: 'underline', textUnderlineOffset: '3px' },
  image: { maxWidth: '100%', height: 'auto', borderRadius: '12px' },
  hr: { border: 'none', borderTop: `1px solid ${emailColors.rule}`, margin: '24px 0' },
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
