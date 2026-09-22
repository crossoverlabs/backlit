import { blocks } from '@backlit/sdk'

import { confirmationSettings } from './resource.ts'
import { updateConfirmationSettings } from './actions.ts'
import { repositories } from '../../container.ts'
import {
  DEFAULT_CONFIRMATION_BODY,
  DEFAULT_CONFIRMATION_SUBJECT,
} from '../../shared/emails/confirmation_template.ts'

export const confirmationSettingsEdit = confirmationSettings.view('edit').use(async (_, view) => {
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
