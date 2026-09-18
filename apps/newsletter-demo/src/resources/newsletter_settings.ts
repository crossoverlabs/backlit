import { defineResource, fields, form, panel } from '@backlit/sdk'

import { repositories } from '../container.ts'
import { newsletterSettingsSchema } from '../schemas/main.ts'

const newsletterSettings = defineResource('newsletter_settings', [
  fields.text('newsletterName', { label: 'Newsletter name' }),
  fields.text('postalAddress', { label: 'Postal address', inputVariant: 'textarea' }),
])

const updateNewsletterSettings = newsletterSettings.action(
  'update',
  newsletterSettingsSchema,
  async (ctx) => {
    await repositories.settings.save({
      newsletterName: ctx.data.newsletterName,
      postalAddress: ctx.data.postalAddress || null,
    })
    // The page stays and reloads the saved record.
    return ctx.refresh().notify({ text: 'Newsletter settings saved.', tone: 'success' })
  }
)

newsletterSettings.view('edit', async (_, view) => {
  view.setTitle('Newsletter')
  const saved = await repositories.settings.get()

  const builder = form(updateNewsletterSettings)
  return builder
    .setContent([
      panel([
        builder.fields(
          newsletterSettings.get('newsletterName'),
          newsletterSettings.get('postalAddress')
        ),
      ])
        .setTitle('Newsletter')
        .setDescription('The email footer shows the name and the postal address.'),
    ])
    .withInitialData({
      newsletterName: saved?.newsletterName ?? '',
      postalAddress: saved?.postalAddress ?? '',
    })
    .setSubmitAction({ label: 'Save settings' })
})

export default newsletterSettings
