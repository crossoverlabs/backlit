import { defineResource, fields } from '@backlit/sdk'

// [!code highlight:4]
export const categories = defineResource('categories', [
  fields.number('id'),
  fields.text('name'),
])
