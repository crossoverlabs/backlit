import { defineResource, fields } from '@backlit/sdk'

// [!code highlight:3]
export const categories = defineResource('categories', [
  fields.text('name'),
])
