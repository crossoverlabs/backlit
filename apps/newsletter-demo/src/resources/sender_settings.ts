import { z } from 'zod'
import { defineResource, fields, form, panel, type ViewDefinition } from '@backlit/sdk'

import { repositories } from '../container.ts'

const senderSettings = defineResource('sender_settings', [
  fields.text('fromName', { label: 'From name' }),
  fields.text('fromEmail', { label: 'From email', format: 'email' }),
  fields.text('replyToEmail', { label: 'Reply-to email', format: 'email' }),
])

const updateSenderSettings = senderSettings.action(
  'update',
  z.object({
    fromName: z.string().trim().min(1),
    fromEmail: z.string().trim().pipe(z.email()),
    replyToEmail: z.string().trim().pipe(z.email()).nullish(),
  }),
  async (ctx) => {
    await repositories.settings.save({
      fromName: ctx.data.fromName,
      fromEmail: ctx.data.fromEmail,
      replyToEmail: ctx.data.replyToEmail || null,
    })
    return ctx
      .redirectTo(senderSettingsEdit)
      .notify({ text: 'Sender settings saved.', tone: 'success' })
  }
)

const senderSettingsEdit: ViewDefinition<'sender_settings', 'edit', readonly []> =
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
