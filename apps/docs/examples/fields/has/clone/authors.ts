import {
  blocks,
  defineResource,
  fields,
  linkTo,
} from '@backlit/sdk'

import { postDetail, posts } from './posts.ts'

const relatedPosts = fields.has('posts', () => posts, {
  label: 'Posts',
  display: 'title',
})

const authors = defineResource('authors', [
  // [!code highlight:8]
  relatedPosts.configure({
    display: fields.text('title').configure({
      link: linkTo(
        () => postDetail,
        (post: { id: number }) => [post.id]
      ),
    }),
  }),
])

authors.view('detail').use(() =>
  blocks
    .datalist({
      posts: [{ id: 10, title: 'First post' }],
    })
    .setFields(authors.pick('posts'))
)

export default authors
