import { defineResource, fields, table } from '@backlit/sdk'

/**
 * A users resource with a single list view. The view is a producer: it returns
 * the rows to display, and the SDK coerces them against the picked columns as it
 * emits the table node.
 *
 * This module is imported lazily — only when a request for one of its views
 * arrives — so nothing here runs at app boot.
 */
const users = defineResource('users', [
  fields.number('id').useLabel('ID'),
  fields.text('name').useLabel('Name'),
  fields.text('email').useLabel('Email').useFormat('email'),
])

users.view('list', () => {
  const rows = [
    { id: 1, name: 'Ada Lovelace', email: 'ada@example.com' },
    { id: 2, name: 'Alan Turing', email: 'alan@example.com' },
  ]

  return table().useTitle('Users').setColumns(users.pick('id', 'name', 'email')).withData(rows)
})

export default users
