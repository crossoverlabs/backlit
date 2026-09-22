import { defineResource, fields } from '@backlit/sdk'

export const newsletterSettings = defineResource('newsletter_settings', [
  fields.text('newsletterName', { label: 'Newsletter name' }),
  fields.text('postalAddress', { label: 'Postal address', inputVariant: 'textarea' }),
])
