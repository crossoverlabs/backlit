import { defineResource, fields, form, panel } from '@backlit/sdk'

import { repositories } from '../container.ts'
import { senderSettingsSchema } from '../schemas/main.ts'

const senderSettings = defineResource('sender_settings', [
  fields.text('fromName', { label: 'From name' }),
  fields.text('fromEmail', { label: 'From email', format: 'email' }),
  fields.text('replyToEmail', { label: 'Reply-to email', format: 'email' }),
])

const updateSenderSettings = senderSettings.action('update', senderSettingsSchema, async (ctx) => {
  await repositories.settings.save({
    fromName: ctx.data.fromName,
    fromEmail: ctx.data.fromEmail,
    replyToEmail: ctx.data.replyToEmail || null,
  })
  // The page stays and reloads the saved record.
  return ctx.refresh().notify({ text: 'Sender settings saved.', tone: 'success' })
})

senderSettings.view('edit', async (_, view) => {
  view.setTitle('Sender')
  const saved = await repositories.settings.get()

  const builder = form(updateSenderSettings)
  return builder
    .setContent([
      panel([
        builder.fields(
          senderSettings.get('fromName'),
          senderSettings.get('fromEmail'),
          senderSettings.get('replyToEmail')
        ),
      ])
        .setTitle('Sender')
        .setDescription('Resend must have a verified domain for the from email.'),
    ])
    .withInitialData({
      fromName: saved?.fromName ?? '',
      fromEmail: saved?.fromEmail ?? '',
      replyToEmail: saved?.replyToEmail ?? '',
    })
    .setSubmitAction({ label: 'Save settings' })
})

export default senderSettings
