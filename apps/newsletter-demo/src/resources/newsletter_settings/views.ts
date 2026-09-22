import { blocks } from '@backlit/sdk'

import { newsletterSettings } from './resource.ts'
import { updateNewsletterSettings } from './actions.ts'
import { repositories } from '../../container.ts'

export const newsletterSettingsEdit = newsletterSettings.view('edit').use(async (_, view) => {
  // Read
  const saved = await repositories.settings.get()

  // Describe the page
  view.setTitle('Newsletter')

  // Build
  const form = blocks.form(updateNewsletterSettings)
  const settingsFields = form.fields(
    newsletterSettings.get('newsletterName'),
    newsletterSettings.get('postalAddress')
  )
  const settingsPanel = blocks.panel([settingsFields])
  form
    .setContent([settingsPanel])
    .withInitialData({
      newsletterName: saved?.newsletterName ?? '',
      postalAddress: saved?.postalAddress ?? '',
    })
    .setSubmitAction({ label: 'Save settings' })

  // Compose. The section gives the page title and the description, and the
  // panel is the box.
  return blocks
    .section('Newsletter')
    .setDescription('The email footer shows the name and the postal address.')
    .setContent([form])
})
