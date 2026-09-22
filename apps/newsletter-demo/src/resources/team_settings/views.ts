import { blocks } from '@backlit/sdk'

import { teamSettings } from './resource.ts'
import { updateTeamSettings } from './actions.ts'
import { repositories } from '../../container.ts'

export const teamSettingsEdit = teamSettings.view('edit').use(async (_, view) => {
  // Read
  const saved = await repositories.settings.get()

  // Derive
  const rows = (saved?.teamEmails ?? []).map((email) => ({ email }))

  // Describe the page
  view.setTitle('Team addresses')

  // Build
  const form = blocks.form(updateTeamSettings)
  const emailsPanel = blocks.panel([
    form
      .repeater('teamEmails', [teamSettings.get('email')])
      .setAddAction({ label: 'Add address' })
      .setRemoveAction({ label: 'Remove' }),
  ])
  form
    .setContent([emailsPanel])
    .withInitialData({ teamEmails: rows })
    .setSubmitAction({ label: 'Save addresses' })

  // Compose. The section gives the page title and the description, and the
  // panel is the box.
  return blocks
    .section('Team addresses')
    .setDescription(
      'These addresses get real email on each send. The app simulates delivery to all other subscribers.'
    )
    .setContent([form])
})
