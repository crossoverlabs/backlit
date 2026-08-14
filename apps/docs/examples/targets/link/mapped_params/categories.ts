import { defineResource, fields } from '@backlit/sdk'

// [!code highlight:9]
export const categories = defineResource('categories', [
  fields.text('slug'),
  fields.text('name', { label: 'Category' }),
])
export const categoryDetail = categories.view(
  'detail',
  { params: ['category'] },
  () => []
)
