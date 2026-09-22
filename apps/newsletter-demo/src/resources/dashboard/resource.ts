import { defineResource, fields } from '@backlit/sdk'

import { rate } from '../../presenters.ts'
import { subscriberSource } from '../../enums/main.ts'

export const dashboard = defineResource('dashboard', [
  // The row of a sent newsletter, which the table of recent newsletters and
  // the engagement chart both read.
  fields.text('id', { label: 'ID' }),
  fields.text('subject', { label: 'Newsletter' }),
  fields.date('sentAt', { label: 'Date', displayVariant: 'date' }),
  fields.number('sent', { label: 'Emails sent', format: 'integer' }),
  rate('openRate', 'Open rate'),
  rate('clickRate', 'Click rate'),
  rate('bounceRate', 'Bounce rate'),

  // Not columns of that row. The stats, the growth chart, the sources, and
  // the clicked links.
  // One count and one rate format each stat. A stat widget shows its own
  // title, thus the label of its field is never read.
  fields.number('count', { format: 'integer' }),
  rate('rate'),
  fields.date('day', { label: 'Day', precision: 'day' }),
  fields.number('subscribed', { label: 'New', format: 'integer' }),
  fields.number('unsubscribed', { label: 'Unsubscribed', format: 'integer' }),
  fields.enum('source', subscriberSource.options, { label: 'Source' }),
  fields.number('total', { label: 'Subscribers', format: 'integer' }),
])
