import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

import { posts } from './posts.ts'

const authors = defineResource('authors', [
  fields.has('featuredPost', () => posts, 'title', {
    label: 'Featured post',
    // [!code highlight]
    cardinality: 'one',
  }),
  fields.has('posts', () => posts, 'title', {
    label: 'Posts',
    // [!code highlight]
    cardinality: 'many',
  }),
])

authors.view('detail', () =>
  datalist()
    .setFields(authors.pick('featuredPost', 'posts'))
    .withData({
      featuredPost: [{ title: 'First post' }],
      posts: [
        { title: 'First post' },
        { title: 'Second post' },
      ],
    })
)

export default authors
