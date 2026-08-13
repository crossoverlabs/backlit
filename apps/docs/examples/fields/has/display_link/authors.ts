import {
  datalist,
  defineResource,
  fields,
  linkTo,
} from '@backlit/sdk'

import { postDetail, posts } from './posts.ts'

const authors = defineResource('authors', [
  fields
    .has('posts', {
      of: () => posts,
      displayKey: 'title',
      // [!code highlight]
      displayHint: linkTo(postDetail),
    })
    .useLabel('Posts'),
])

authors.view('detail', () =>
  datalist()
    .setFields(authors.pick('posts'))
    .withData({
      posts: [
        { id: 10, title: 'First post' },
        { id: 11, title: 'Second post' },
      ],
    })
)

export default authors
