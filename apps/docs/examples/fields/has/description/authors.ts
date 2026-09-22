import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

import { posts } from './posts.ts'

const authors = defineResource('authors', [
  fields.has('posts', () => posts, {
    label: 'Posts',
    display: 'title',
    // [!code highlight]
    description: 'Posts written by this author.',
  }),
])

authors.view('detail').use(() =>
  blocks
    .datalist({
      posts: [
        { title: 'First post' },
        { title: 'Second post' },
      ],
    })
    .setFields(authors.pick('posts'))
)

export default authors
