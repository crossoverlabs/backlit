import {
  blocks,
  defineResource,
  fields,
  linkTo,
} from '@backlit/sdk'

import { postDetail, posts } from './posts.ts'

const authors = defineResource('authors', [
  // [!code highlight:11]
  fields.has('posts', () => posts, {
    display: fields.text('title').configure({
      link: linkTo(
        () => postDetail,
        (post: { id: number }) => [post.id]
      ),
    }),
    label: 'Posts',
    description: 'Posts written by this author.',
    cardinality: 'many',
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
