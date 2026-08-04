import { defineResource, fields, panel, table } from '@backlit/sdk'

import { app } from '../app.ts'

/**
 * The app's own presentation settings, read back as a resource. It reaches for
 * the app rather than a data file because the app *is* its data source — and it
 * may do so safely: resources are held behind lazy loaders, so `app.ts` has
 * finished evaluating long before this module is imported.
 *
 * Preferences are a flat object, not a collection, so they are projected into
 * setting/value rows here. That projection is the resource's own business; what
 * reaches a renderer is an ordinary table.
 */
const preferences = defineResource('preferences', [
  fields.text('setting').useLabel('Setting'),
  fields.text('value').useLabel('Value'),
])

preferences.view('list', (_, view) => {
  view.useTitle('Preferences').useDescription('How this app presents itself.')

  const authored = app.toManifest().preferences

  const rows = [
    ...(authored.title ? [{ setting: 'Title', value: authored.title }] : []),
    ...(authored.logo ? [{ setting: 'Logo', value: authored.logo }] : []),
    ...Object.entries(authored.colors ?? {}).map(([name, value]) => ({
      setting: `Colour — ${name}`,
      value,
    })),
  ]

  return panel([
    table().setFields(preferences.pick('setting', 'value')).withData(rows),
  ])
    .useTitle('Settings', { icon: 'settings' })
    .useDescription('What this store is configured with')
})

export default preferences
