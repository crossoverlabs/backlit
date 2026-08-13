import { defineResource, fields } from '@backlit/sdk'

// [!code highlight:9]
export const posts = defineResource('posts', [
  fields.number('id'),
  fields.text('title'),
])
export const postDetail = posts.view(
  'detail',
  { params: ['id'] },
  () => []
)
