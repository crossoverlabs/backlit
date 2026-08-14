import {
  datalist,
  defineResource,
  fields,
  linkTo,
} from '@backlit/sdk'

import { postDetail, posts } from './posts.ts'

const authors = defineResource('authors', [
  fields.has('posts', () => posts, 'title', {
    // [!code highlight]
    displayVariant: linkTo(postDetail),
    label: 'Posts',
  }),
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
