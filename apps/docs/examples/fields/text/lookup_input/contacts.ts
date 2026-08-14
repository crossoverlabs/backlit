import { defineResource, fields } from '@backlit/sdk'

// [!code highlight:12]
const contacts = defineResource('contacts', [
  fields.text('name', { label: 'Name' }),
  fields.text('email', {
    label: 'Email',
    displayVariant: 'email',
  }),
])

export const contactsLookup = contacts.lookup(
  'picker',
  (_ctx, lookup) =>
    lookup
      .setFields(contacts.pick('name', 'email'))
      .withData([])
)
