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
  fields
    .has('posts', {
      of: () => posts,
      displayKey: 'title',
      displayHint: postLink,
      inputHint: postLink,
    })
    .setLabel('Posts')
    .setDescription('Posts written by this author.')
    .setCardinality('many'),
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
