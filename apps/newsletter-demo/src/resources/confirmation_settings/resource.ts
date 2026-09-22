import { defineResource, fields } from '@backlit/sdk'

export const confirmationSettings = defineResource('confirmation_settings', [
  fields.text('confirmationSubject', { label: 'Subject' }),
  fields.text('confirmationBody', {
    label: 'Body',
    format: 'markdown',
    description:
      'Use {{newsletter_name}} and {{confirm_url}} in the subject and the body. The body must contain {{confirm_url}}.',
  }),
])
