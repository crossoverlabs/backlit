import { blocks } from '@backlit/sdk'

import { confirmationSettings } from './resource.ts'
import { updateConfirmationSettings } from './actions.ts'
import { repositories } from '../../container.ts'
import {
  DEFAULT_CONFIRMATION_BODY,
  DEFAULT_CONFIRMATION_SUBJECT,
} from '../../shared/emails/confirmation_template.ts'

export const confirmationSettingsEdit = confirmationSettings.view('edit').use(async (_, view) => {
  // Read
  const [saved, emailValues] = await Promise.all([
    repositories.settings.get(),
    repositories.settings.emailValues(),
  ])

  // Describe the page
  view.setTitle('Confirmation email')

  // Build
  const form = blocks.form(updateConfirmationSettings)
  const subjectFields = form.fields(confirmationSettings.get('confirmationSubject'))
  const subjectPanel = blocks.panel([subjectFields])
  const bodyFields = form.fields(confirmationSettings.get('confirmationBody'))
  const bodyPanel = blocks.panel([bodyFields])
  form
    .setContent([subjectPanel, bodyPanel])
    .withInitialData({
      // The editor sees the default text until a save.
      confirmationSubject: saved?.confirmationSubject ?? DEFAULT_CONFIRMATION_SUBJECT,
      confirmationBody: saved?.confirmationBody ?? DEFAULT_CONFIRMATION_BODY,
      emailValues,
    })
    .setSubmitAction({ label: 'Save settings' })

  // Compose. The section gives the page title and the description, and the
  // panels are the boxes.
  return blocks
    .section('Confirmation email')
    .setDescription('A new subscriber gets this email and confirms the address with its link.')
    .setContent([form])
})
