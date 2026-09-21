import { defineResource, fields } from '@backlit/sdk'

// [!code highlight:3]
export const posts = defineResource('posts', [
  fields.text('title'),
])
