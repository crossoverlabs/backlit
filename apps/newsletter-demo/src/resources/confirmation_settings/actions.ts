import { confirmationSettings } from './resource.ts'
import { repositories } from '../../container.ts'
import { confirmationSettingsSchema } from '../../schemas.ts'

export const updateConfirmationSettings = confirmationSettings
  .action('update', confirmationSettingsSchema)
  .use(async (ctx) => {
    await repositories.settings.save({
      confirmationSubject: ctx.data.confirmationSubject,
      confirmationBody: ctx.data.confirmationBody,
    })
    // The page stays and reloads the saved record.
    return ctx.refresh().notify({ text: 'Confirmation email saved.', tone: 'success' })
  })
