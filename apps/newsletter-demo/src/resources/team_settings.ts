import { blocks, defineResource, fields } from '@backlit/sdk'

import { repositories } from '../container.ts'
import { teamSettingsSchema } from '../schemas/main.ts'

const teamSettings = defineResource('team_settings', [])

const updateTeamSettings = teamSettings.action('update', teamSettingsSchema).use(async (ctx) => {
  // The column compares without case sensitivity, so one address in two
  // cases is one address.
  const teamEmails = [...new Set(ctx.data.teamEmails.map((row) => row.email.toLowerCase()))]
  await repositories.settings.save({ teamEmails })
  // The page stays and reloads the saved record, with the addresses as the
  // server stored them.
  return ctx.refresh().notify({ text: 'Team addresses saved.', tone: 'success' })
})

teamSettings.view('edit').use(async (_, view) => {
  view.setTitle('Team addresses')
  const saved = await repositories.settings.get()

  const builder = blocks.form(updateTeamSettings)
  const teamEmails = builder
    .repeater('teamEmails', [fields.text('email', { label: 'Email', format: 'email' })])
    .setAddAction({ label: 'Add address' })
    .setRemoveAction({ label: 'Remove' })

  builder
    .setContent([blocks.panel([teamEmails])])
    .withInitialData({ teamEmails: (saved?.teamEmails ?? []).map((email) => ({ email })) })
    .setSubmitAction({ label: 'Save addresses' })

  // The section gives the page title and the description, and the panel is the box.
  return blocks
    .section('Team addresses')
    .setDescription(
      'These addresses get real email on each send. The app simulates delivery to all other subscribers.'
    )
    .setContent([builder])
})

export default teamSettings
