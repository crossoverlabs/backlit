import { senderSettings } from './resource.ts'
import { repositories } from '../../container.ts'
import { senderSettingsSchema } from '../../schemas.ts'

export const updateSenderSettings = senderSettings
  .action('update', senderSettingsSchema)
  .use(async (ctx) => {
    await repositories.settings.save({
      fromName: ctx.data.fromName,
      fromEmail: ctx.data.fromEmail,
      replyToEmail: ctx.data.replyToEmail || null,
    })
    // The page stays and reloads the saved record.
    return ctx.refresh().notify({ text: 'Sender settings saved.', tone: 'success' })
  })
