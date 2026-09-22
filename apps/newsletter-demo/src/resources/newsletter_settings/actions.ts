import { newsletterSettings } from './resource.ts'
import { repositories } from '../../container.ts'
import { newsletterSettingsSchema } from '../../schemas.ts'

export const updateNewsletterSettings = newsletterSettings
  .action('update', newsletterSettingsSchema)
  .use(async (ctx) => {
    await repositories.settings.save({
      newsletterName: ctx.data.newsletterName,
      postalAddress: ctx.data.postalAddress || null,
    })
    // The page stays and reloads the saved record.
    return ctx.refresh().notify({ text: 'Newsletter settings saved.', tone: 'success' })
  })
