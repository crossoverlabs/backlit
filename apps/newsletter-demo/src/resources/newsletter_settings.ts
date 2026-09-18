import { z } from 'zod'
import { defineResource, fields, form, panel, type ViewDefinition } from '@backlit/sdk'

import { repositories } from '../container.ts'

const newsletterSettings = defineResource('newsletter_settings', [
  fields.text('newsletterName', { label: 'Newsletter name' }),
  fields.text('postalAddress', { label: 'Postal address', inputVariant: 'textarea' }),
])

const updateNewsletterSettings = newsletterSettings.action(
  'update',
  z.object({
    newsletterName: z.string().trim().min(1),
    postalAddress: z.string().trim().nullish(),
  }),
  async (ctx) => {
    await repositories.settings.save({
      newsletterName: ctx.data.newsletterName,
      postalAddress: ctx.data.postalAddress || null,
    })
    return ctx
      .redirectTo(newsletterSettingsEdit)
      .notify({ text: 'Newsletter settings saved.', tone: 'success' })
  }
)

const newsletterSettingsEdit: ViewDefinition<'newsletter_settings', 'edit', readonly []> =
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
