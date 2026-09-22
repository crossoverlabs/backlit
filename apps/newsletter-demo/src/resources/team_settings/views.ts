import { blocks, fields } from '@backlit/sdk'

import { teamSettings } from './resource.ts'
import { updateTeamSettings } from './actions.ts'
import { repositories } from '../../container.ts'

export const teamSettingsEdit = teamSettings.view('edit').use(async (_, view) => {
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
