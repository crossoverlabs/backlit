import { blocks } from '@backlit/sdk'

import { senderSettings } from './resource.ts'
import { updateSenderSettings } from './actions.ts'
import { repositories } from '../../container.ts'

export const senderSettingsEdit = senderSettings.view('edit').use(async (_, view) => {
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
