import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

import { posts } from './posts.ts'

const authors = defineResource('authors', [
  // [!code highlight:4]
  fields.has('posts', () => posts, {
    label: 'Posts',
    display: 'title',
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
