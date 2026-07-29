import { defineResource, fields, panel, table } from '@backlit/sdk'

import { from } from '../data/query.ts'

/**
 * The product categories. Products reference these records by name and id; the
 * `products` count is the number of catalog items in each. Rows are read from
 * `data/categories.json` through the query language.
 */
const categories = defineResource('categories', [
  fields.number('id').useLabel('ID'),
  fields.text('name').useLabel('Category'),
  fields.text('slug').useLabel('Slug'),
  fields.number('products').useLabel('Products').useFormat('integer'),
])

categories.view('list', (_, view) => {
  view.useTitle('Categories').useDescription('How your catalog is organised.')

  const rows = from('categories').all()
  return panel([
    table().setColumns(categories.pick('name', 'slug', 'products')).withData(rows),
  ]).useHeader('All categories', { icon: 'categories', description: `${rows.length} in total` })
})

export default categories
