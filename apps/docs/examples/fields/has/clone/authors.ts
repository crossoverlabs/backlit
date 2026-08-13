import {
  datalist,
  defineResource,
  fields,
  linkTo,
} from '@backlit/sdk'

import { postDetail, posts } from './posts.ts'

const relatedPosts = fields
  .has('posts', { of: () => posts, displayKey: 'title' })
  .useLabel('Posts')

const authors = defineResource('authors', [
  // [!code highlight]
  relatedPosts.clone().useDisplayHint(linkTo(postDetail)),
])

authors.view('detail', () =>
  datalist()
    .setFields(authors.pick('posts'))
    .withData({ posts: [{ id: 10, title: 'First post' }] })
)

export default authors
