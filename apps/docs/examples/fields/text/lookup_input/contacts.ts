import { defineResource, fields } from '@backlit/sdk'

// [!code highlight:12]
const contacts = defineResource('contacts', [
  fields.text('name').setLabel('Name'),
  fields.text('email').setLabel('Email').setFormat('email'),
])

export const contactsLookup = contacts.lookup(
  'picker',
  (_ctx, lookup) =>
    lookup
      .setFields(contacts.pick('name', 'email'))
      .withData([])
)
