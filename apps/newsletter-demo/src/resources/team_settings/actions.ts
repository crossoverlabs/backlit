import { teamSettings } from './resource.ts'
import { repositories } from '../../container.ts'
import { teamSettingsSchema } from '../../schemas.ts'

export const updateTeamSettings = teamSettings
  .action('update', teamSettingsSchema)
  .use(async (ctx) => {
    // The column compares without case sensitivity, so one address in two
    // cases is one address.
    const teamEmails = [...new Set(ctx.data.teamEmails.map((row) => row.email.toLowerCase()))]
    await repositories.settings.save({ teamEmails })
    // The page stays and reloads the saved record, with the addresses as the
    // server stored them.
    return ctx.refresh().notify({ text: 'Team addresses saved.', tone: 'success' })
  })
