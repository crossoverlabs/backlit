import { defineResource, fields } from '@backlit/sdk'

import { rate } from '../../presenters.ts'

export const dashboard = defineResource('dashboard', [
  fields.text('id', { label: 'ID' }),
  fields.text('subject', { label: 'Newsletter' }),
  fields.date('sentAt', { label: 'Date', displayVariant: 'date' }),
  fields.number('sent', { label: 'Emails sent', format: 'integer' }),
  rate('openRate', 'Open rate'),
  rate('clickRate', 'Click rate'),
  rate('bounceRate', 'Bounce rate'),
])
