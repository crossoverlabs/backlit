import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

import { posts } from './posts.ts'

const authors = defineResource('authors', [
  fields
    .has('featuredPost', {
      of: () => posts,
      displayKey: 'title',
    })
    .setLabel('Featured post')
    // [!code highlight]
    .setCardinality('one'),
  fields
    .has('posts', { of: () => posts, displayKey: 'title' })
    .setLabel('Posts')
    // [!code highlight]
    .setCardinality('many'),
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
