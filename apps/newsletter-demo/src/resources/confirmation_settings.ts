import { blocks, defineResource, fields } from '@backlit/sdk'

import { repositories } from '../container.ts'
import { confirmationSettingsSchema } from '../schemas/main.ts'
import {
  DEFAULT_CONFIRMATION_BODY,
  DEFAULT_CONFIRMATION_SUBJECT,
} from '../shared/emails/confirmation_template.ts'

const confirmationSettings = defineResource('confirmation_settings', [
  fields.text('confirmationSubject', { label: 'Subject' }),
  fields.text('confirmationBody', {
    label: 'Body',
    format: 'markdown',
    description:
      'Use {{newsletter_name}} and {{confirm_url}} in the subject and the body. The body must contain {{confirm_url}}.',
  }),
])

const updateConfirmationSettings = confirmationSettings
  .action('update', confirmationSettingsSchema)
  .use(async (ctx) => {
    await repositories.settings.save({
      confirmationSubject: ctx.data.confirmationSubject,
      confirmationBody: ctx.data.confirmationBody,
    })
    // The page stays and reloads the saved record.
    return ctx.refresh().notify({ text: 'Confirmation email saved.', tone: 'success' })
  })

confirmationSettings.view('edit').use(async (_, view) => {
  view.setTitle('Confirmation email')
  const [saved, emailValues] = await Promise.all([
    repositories.settings.get(),
    repositories.settings.emailValues(),
  ])

  const builder = blocks.form(updateConfirmationSettings)
  builder
    .setContent([
      blocks.panel([builder.fields(confirmationSettings.get('confirmationSubject'))]),
      blocks.panel([builder.fields(confirmationSettings.get('confirmationBody'))]),
    ])
    .withInitialData({
      // The editor sees the default text until a save.
      confirmationSubject: saved?.confirmationSubject ?? DEFAULT_CONFIRMATION_SUBJECT,
      confirmationBody: saved?.confirmationBody ?? DEFAULT_CONFIRMATION_BODY,
      emailValues,
    })
    .setSubmitAction({ label: 'Save settings' })

  // The section gives the page title and the description, and the panels are the boxes.
  return blocks
    .section('Confirmation email')
    .setDescription('A new subscriber gets this email and confirms the address with its link.')
    .setContent([builder])
})

export default confirmationSettings
