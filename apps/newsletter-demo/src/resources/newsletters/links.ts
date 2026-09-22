import { defineResource, fields } from '@backlit/sdk'

/**
 * A link of the body of a newsletter that a recipient clicked, with how many
 * clicks it got. The app registers no area for it ([[0122]]), thus it has no
 * address and nothing reads or writes it on its own. It owns the fields of a
 * link row, which the report of a newsletter and the dashboard both show.
 */
export const newsletterLinks = defineResource('newsletter_links', [
  fields.text('url', { label: 'Link' }),
  fields.number('clicks', { label: 'Clicks', format: 'integer' }),
])
