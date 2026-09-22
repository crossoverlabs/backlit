import { fields, defineResource } from '@backlit/sdk'

import { repositories } from '../container.ts'

/** Why deals are lost. An admin keeps the list under settings. */
const lostReasons = defineResource('lostReasons', [
  fields.text('id', { label: 'ID' }),
  fields.text('name', { label: 'Reason' }),
  fields.boolean('active', { label: 'Active' }),
])

/** The active reasons as a closed list, for the close-lost dialog. */
export const lostReasonsLookup = lostReasons.lookup('options').use(async (_, lookup) =>
  lookup
    .setFields(lostReasons.pick('id', 'name'))
    .withData(await repositories.lostReasons.options()))

export default lostReasons
