import { blocks } from '@backlit/sdk'

import { senderSettings } from './resource.ts'
import { updateSenderSettings } from './actions.ts'
import { repositories } from '../../container.ts'

export const senderSettingsEdit = senderSettings.view('edit').use(async (_, view) => {
  // Read
  const saved = await repositories.settings.get()

  // Describe the page
  view.setTitle('Sender')

  // Build
  const form = blocks.form(updateSenderSettings)
  const settingsFields = form.fields(
    senderSettings.get('fromName'),
    senderSettings.get('fromEmail'),
    senderSettings.get('replyToEmail')
  )
  const settingsPanel = blocks.panel([settingsFields])
  form
    .setContent([settingsPanel])
    .withInitialData({
      fromName: saved?.fromName ?? '',
      fromEmail: saved?.fromEmail ?? '',
      replyToEmail: saved?.replyToEmail ?? '',
    })
    .setSubmitAction({ label: 'Save settings' })

  // Compose. The section gives the page title and the description, and the
  // panel is the box.
  return blocks
    .section('Sender')
    .setDescription('Resend must have a verified domain for the from email.')
    .setContent([form])
})
