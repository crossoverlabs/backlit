import { blocks, defineResource, fields } from '@backlit/sdk'

import { repositories } from '../container.ts'
import { newsletterSettingsSchema } from '../schemas/main.ts'

const newsletterSettings = defineResource('newsletter_settings', [
  fields.text('newsletterName', { label: 'Newsletter name' }),
  fields.text('postalAddress', { label: 'Postal address', inputVariant: 'textarea' }),
])

const updateNewsletterSettings = newsletterSettings
  .action('update', newsletterSettingsSchema)
  .use(async (ctx) => {
    await repositories.settings.save({
      newsletterName: ctx.data.newsletterName,
      postalAddress: ctx.data.postalAddress || null,
    })
    // The page stays and reloads the saved record.
    return ctx.refresh().notify({ text: 'Newsletter settings saved.', tone: 'success' })
  })

newsletterSettings.view('edit').use(async (_, view) => {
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

export default newsletterSettings
