import { defineResource, fields } from '@backlit/sdk'

// [!code highlight:12]
const contacts = defineResource('contacts', [
  fields.text('name').useLabel('Name'),
  fields.text('email').useLabel('Email').useFormat('email'),
])

export const contactsLookup = contacts.lookup(
  'picker',
  (_ctx, lookup) =>
    lookup
      .setFields(contacts.pick('name', 'email'))
      .withData([])
)
