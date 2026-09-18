import { defineResource, fields, form, panel } from '@backlit/sdk'

import { repositories } from '../container.ts'
import { confirmationSettingsSchema } from '../schemas/main.ts'
import {
  DEFAULT_CONFIRMATION_BODY,
  DEFAULT_CONFIRMATION_SUBJECT,
} from '../shared/emails/confirmation_template.ts'

const confirmationSettings = defineResource('confirmation_settings', [
  fields.text('confirmationSubject', { label: 'Subject' }),
  fields.text('confirmationBody', { label: 'Body', format: 'markdown' }),
])

const updateConfirmationSettings = confirmationSettings.action(
  'update',
  confirmationSettingsSchema,
  async (ctx) => {
    await repositories.settings.save({
      confirmationSubject: ctx.data.confirmationSubject,
      confirmationBody: ctx.data.confirmationBody,
    })
    // The page stays and reloads the saved record.
    return ctx.refresh().notify({ text: 'Confirmation email saved.', tone: 'success' })
  }
)

confirmationSettings.view('edit', async (_, view) => {
  view.setTitle('Confirmation email')
  const [saved, emailValues] = await Promise.all([
    repositories.settings.get(),
    repositories.settings.emailValues(),
  ])

  const builder = form(updateConfirmationSettings)
  return builder
    .setContent([
      panel([builder.fields(confirmationSettings.get('confirmationSubject'))])
        .setTitle('Subject')
        .setDescription('A new subscriber gets this email and confirms the address with its link.'),
      panel([builder.fields(confirmationSettings.get('confirmationBody'))])
        .setTitle('Content')
        .setDescription(
          'Use {{newsletter_name}} and {{confirm_url}} in the subject and the body. The body must contain {{confirm_url}}.'
        ),
    ])
    .withInitialData({
      // The editor sees the default text until a save.
      confirmationSubject: saved?.confirmationSubject ?? DEFAULT_CONFIRMATION_SUBJECT,
      confirmationBody: saved?.confirmationBody ?? DEFAULT_CONFIRMATION_BODY,
      emailValues,
    })
    .setSubmitAction({ label: 'Save settings' })
})

export default confirmationSettings
