import {
  datalist,
  defineResource,
  fields,
  linkTo,
} from '@backlit/sdk'

import { postDetail, posts } from './posts.ts'

const postLink = linkTo(postDetail)

const authors = defineResource('authors', [
  // [!code highlight:10]
  fields.has('posts', () => posts, 'title', {
    displayVariant: postLink,
    inputVariant: postLink,
    label: 'Posts',
    description: 'Posts written by this author.',
    cardinality: 'many',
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
