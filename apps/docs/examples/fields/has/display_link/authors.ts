import {
  blocks,
  defineResource,
  fields,
  linkTo,
} from '@backlit/sdk'

import { postDetail, posts } from './posts.ts'

const authors = defineResource('authors', [
  fields.has('posts', () => posts, {
    // [!code highlight:6]
    display: fields.text('title').configure({
      link: linkTo(
        () => postDetail,
        (post: { id: number }) => [post.id]
      ),
    }),
    label: 'Posts',
  }),
])

authors.view('detail').use(() =>
  blocks
    .datalist({
      posts: [
        { id: 10, title: 'First post' },
        { id: 11, title: 'Second post' },
      ],
    })
    .setFields(authors.pick('posts'))
)

export default authors
