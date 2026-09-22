import { blocks } from '@backlit/sdk'

import { newsletterSettings } from './resource.ts'
import { updateNewsletterSettings } from './actions.ts'
import { repositories } from '../../container.ts'

export const newsletterSettingsEdit = newsletterSettings.view('edit').use(async (_, view) => {
  view.setTitle('Newsletter')
  const saved = await repositories.settings.get()

  const builder = blocks.form(updateNewsletterSettings)
  builder
    .setContent([
      blocks.panel([
        builder.fields(
          newsletterSettings.get('newsletterName'),
          newsletterSettings.get('postalAddress')
        ),
      ]),
    ])
    .withInitialData({
      newsletterName: saved?.newsletterName ?? '',
      postalAddress: saved?.postalAddress ?? '',
    })
    .setSubmitAction({ label: 'Save settings' })

  // The section gives the page title and the description, and the panel is the box.
  return blocks
    .section('Newsletter')
    .setDescription('The email footer shows the name and the postal address.')
    .setContent([builder])
})
