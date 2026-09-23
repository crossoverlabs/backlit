import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const users = defineResource('users', [
  fields
    .image('avatarUrl', {
      label: 'Avatar',
      // [!code highlight]
      displayVariant: 'avatar',
    })
    // The alternative text of each record is the person's name.
    // [!code highlight]
    .configure((row: { name: string }) => ({
      alt: row.name,
    })),
  fields.text('name', { label: 'Name' }),
  fields.text('email', { label: 'Email', format: 'email' }),
])

users.view('list').use(() =>
  blocks
    .table([
      {
        avatarUrl:
          'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=80',
        name: 'Ada Lovelace',
        email: 'ada@example.com',
      },
      {
        avatarUrl: null,
        name: 'Alan Turing',
        email: 'alan@example.com',
      },
    ])
    .setFields([
      // [!code highlight:7]
      fields.group(
        'user',
        users.pick('avatarUrl', 'name', 'email'),
        {
          label: 'User',
        }
      ),
    ])
)

export default users
