import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

import { posts } from './posts.ts'

const authors = defineResource('authors', [
  fields
    .has('posts', { of: () => posts, displayKey: 'title' })
    .setLabel('Posts')
    // [!code highlight]
    .setDescription('Posts written by this author.'),
])

authors.view('detail', () =>
  datalist()
    .setFields(authors.pick('posts'))
    .withData({
      posts: [
        { title: 'First post' },
        { title: 'Second post' },
      ],
    })
)

export default authors
