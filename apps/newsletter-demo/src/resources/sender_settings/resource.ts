import { defineResource, fields } from '@backlit/sdk'

export const senderSettings = defineResource('sender_settings', [
  fields.text('fromName', { label: 'From name' }),
  fields.text('fromEmail', { label: 'From email', format: 'email' }),
  fields.text('replyToEmail', { label: 'Reply-to email', format: 'email' }),
])
