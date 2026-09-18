import { z } from 'zod'
import { defineResource, fields, form, panel, type ViewDefinition } from '@backlit/sdk'

import { repositories } from '../container.ts'

const teamSettings = defineResource('team_settings', [])

const updateTeamSettings = teamSettings.action(
  'update',
  z.object({
    teamEmails: z.array(z.object({ email: z.string().trim().pipe(z.email()) })),
  }),
  async (ctx) => {
    // The column compares without case sensitivity, so one address in two
    // cases is one address.
    const teamEmails = [...new Set(ctx.data.teamEmails.map((row) => row.email.toLowerCase()))]
    await repositories.settings.save({ teamEmails })
    return ctx
      .redirectTo(teamSettingsEdit)
      .notify({ text: 'Team addresses saved.', tone: 'success' })
  }
)

const teamSettingsEdit: ViewDefinition<'team_settings', 'edit', readonly []> = teamSettings.view(
  'edit',
  async (_, view) => {
    view.setTitle('Team addresses')
    const saved = await repositories.settings.get()

    const builder = form(updateTeamSettings)
    const teamEmails = builder
      .repeater('teamEmails', [fields.text('email', { label: 'Email', format: 'email' })])
      .setAddAction({ label: 'Add address' })
      .setRemoveAction({ label: 'Remove' })

    return builder
      .setContent([
        panel([teamEmails])
          .setTitle('Team addresses')
          .setDescription(
            'These addresses get real email on each send. The app simulates delivery to all other subscribers.'
          ),
      ])
      .withInitialData({ teamEmails: (saved?.teamEmails ?? []).map((email) => ({ email })) })
      .setSubmitAction({ label: 'Save addresses' })
  }
)

export default teamSettings
