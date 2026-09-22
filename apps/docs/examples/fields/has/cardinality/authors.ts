import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

import { posts } from './posts.ts'

const authors = defineResource('authors', [
  fields.has('featuredPost', () => posts, {
    label: 'Featured post',
    display: 'title',
    // [!code highlight]
    cardinality: 'one',
  }),
  fields.has('posts', () => posts, {
    label: 'Posts',
    display: 'title',
    // [!code highlight]
    cardinality: 'many',
  }),
])

authors.view('detail').use(() =>
  blocks
    .datalist({
      featuredPost: [{ title: 'First post' }],
      posts: [
        { title: 'First post' },
        { title: 'Second post' },
      ],
    })
    .setFields(authors.pick('featuredPost', 'posts'))
)

export default authors
