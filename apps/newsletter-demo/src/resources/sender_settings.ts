import { blocks, defineResource, fields } from '@backlit/sdk'

import { repositories } from '../container.ts'
import { senderSettingsSchema } from '../schemas/main.ts'

const senderSettings = defineResource('sender_settings', [
  fields.text('fromName', { label: 'From name' }),
  fields.text('fromEmail', { label: 'From email', format: 'email' }),
  fields.text('replyToEmail', { label: 'Reply-to email', format: 'email' }),
])

const updateSenderSettings = senderSettings
  .action('update', senderSettingsSchema)
  .use(async (ctx) => {
    await repositories.settings.save({
      fromName: ctx.data.fromName,
      fromEmail: ctx.data.fromEmail,
      replyToEmail: ctx.data.replyToEmail || null,
    })
    // The page stays and reloads the saved record.
    return ctx.refresh().notify({ text: 'Sender settings saved.', tone: 'success' })
  })

senderSettings.view('edit').use(async (_, view) => {
  view.setTitle('Sender')
  const saved = await repositories.settings.get()

  const builder = blocks.form(updateSenderSettings)
  builder
    .setContent([
      blocks.panel([
        builder.fields(
          senderSettings.get('fromName'),
          senderSettings.get('fromEmail'),
          senderSettings.get('replyToEmail')
        ),
      ]),
    ])
    .withInitialData({
      fromName: saved?.fromName ?? '',
      fromEmail: saved?.fromEmail ?? '',
      replyToEmail: saved?.replyToEmail ?? '',
    })
    .setSubmitAction({ label: 'Save settings' })

  // The section gives the page title and the description, and the panel is the box.
  return blocks
    .section('Sender')
    .setDescription('Resend must have a verified domain for the from email.')
    .setContent([builder])
})

export default senderSettings
