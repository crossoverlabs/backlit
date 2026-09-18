import assert from 'node:assert/strict'
import { test } from 'node:test'

import { renderMarkdown } from '../src/shared/emails/markdown.ts'
import { CONFIRMATION_SHELL, NEWSLETTER_SHELL } from '../src/shared/emails/generated/shells.ts'
import {
  composeConfirmation,
  composeNewsletter,
  escapeHtml,
  type NewsletterEmailValues,
} from '../src/shared/emails/compose.ts'

/** The hidden characters that fill the preview text to 150 characters. */
const PADDING = '‌​‍‎‏﻿'

const newsletter: NewsletterEmailValues = {
  subject: 'Tom & Jerry <live>',
  previewText: 'A "short" preview',
  bodyMarkdown: '## Hello\n\nThe body.',
  newsletterName: "Raven's letter",
  postalAddress: '1 Main Street\nSpringfield',
  unsubscribeUrl: 'https://example.invalid/unsubscribe/abc?x=1&y=2',
}

/** Replaces each occurrence of each placeholder with the HTML that the spec expects. */
function expected(shell: string, html: Record<string, string>) {
  return Object.entries(html).reduce((text, [name, value]) => text.replaceAll(name, value), shell)
}

test('escapes the five characters that HTML text and attributes reserve', () => {
  assert.equal(
    escapeHtml(`<a href="x" title='y'>&</a>`),
    '&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;&lt;/a&gt;'
  )
  assert.equal(escapeHtml('plain text'), 'plain text')
})

test('fills each placeholder of the newsletter shell', () => {
  assert.equal(
    composeNewsletter(newsletter),
    expected(NEWSLETTER_SHELL, {
      '%%SUBJECT%%': 'Tom &amp; Jerry &lt;live&gt;',
      '%%PREVIEW_TEXT%%': 'A &quot;short&quot; preview' + PADDING.repeat(150 - 17),
      '%%BODY%%': renderMarkdown('## Hello\n\nThe body.'),
      '%%NEWSLETTER_NAME%%': 'Raven&#39;s letter',
      '%%POSTAL_ADDRESS%%': '1 Main Street<br />Springfield',
      '%%UNSUBSCRIBE_URL%%': 'https://example.invalid/unsubscribe/abc?x=1&amp;y=2',
    })
  )
})

test('fills each placeholder of the confirmation shell', () => {
  assert.equal(
    composeConfirmation({
      bodyMarkdown: '[Confirm](https://example.invalid/confirm/abc)',
      newsletterName: 'Raven',
      postalAddress: '1 Main Street\r\nSpringfield',
    }),
    expected(CONFIRMATION_SHELL, {
      '%%BODY%%': renderMarkdown('[Confirm](https://example.invalid/confirm/abc)'),
      '%%NEWSLETTER_NAME%%': 'Raven',
      '%%POSTAL_ADDRESS%%': '1 Main Street<br />Springfield',
    })
  )
})

test('leaves no placeholder in the composed emails', () => {
  assert.equal(composeNewsletter(newsletter).match(/%%[A-Z_]+%%/g), null)
  assert.equal(
    composeConfirmation({ bodyMarkdown: 'Body', newsletterName: 'Raven', postalAddress: '' }).match(
      /%%[A-Z_]+%%/g
    ),
    null
  )
})

test('does not fill placeholder text that a value contains', () => {
  const html = composeNewsletter({
    ...newsletter,
    subject: '%%NEWSLETTER_NAME%%',
    bodyMarkdown: 'Write %%SUBJECT%% here.',
  })

  assert.deepEqual(html.match(/%%[A-Z_]+%%/g), ['%%NEWSLETTER_NAME%%', '%%SUBJECT%%'])
})

test('cuts a long preview text at 150 characters and adds no padding', () => {
  const html = composeNewsletter({ ...newsletter, previewText: 'x'.repeat(200) })

  assert.ok(html.includes(`>${'x'.repeat(150)}<`))
  assert.ok(!html.includes('x'.repeat(151)))
  assert.ok(!html.includes(PADDING))
})
