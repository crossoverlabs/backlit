import { defineResource, fields } from '@backlit/sdk'

/**
 * A link of the body of a newsletter that a recipient clicked, with how many
 * clicks it got. It belongs to a newsletter ([[0122]]): the app registers no
 * area for it, thus it has no address, and nothing reads or writes it on its
 * own. The report of a newsletter and the dashboard both show its rows.
 */
export const newsletterLinks = defineResource('newsletter_links', [
  fields.text('url', { label: 'Link' }),
  fields.number('clicks', { label: 'Clicks', format: 'integer' }),
])
