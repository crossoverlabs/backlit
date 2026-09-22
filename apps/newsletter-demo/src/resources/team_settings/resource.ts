import { defineResource, fields } from '@backlit/sdk'

export const teamSettings = defineResource('team_settings', [
  // The settings row has no column of its own. The addresses are rows of a
  // repeater, and this is the one field of a row.
  fields.text('email', { label: 'Email', format: 'email' }),
])
