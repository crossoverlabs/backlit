import { callout, datalist, defineResource, fields, panel, table } from '@backlit/sdk'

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

/**
 * One category, addressed by its declared param ([[0094]]). It is exported
 * because a product's `category` link targets it — a link target names the
 * view itself, so this const is what turns that column into a link.
 */
export const categoryDetail = categories.view('detail', { params: ['id'] }, (ctx, view) => {
  const category = from('categories').where('id', Number(ctx.paramValues.id)).first()

  if (!category) {
    view.useTitle('Category not found')
    return callout(`No category with id ${ctx.paramValues.id}.`).useTone('warning')
  }

  view.useTitle(category.name as string)

  return panel([
    datalist().setFields(categories.pick('name', 'slug', 'products')).withData(category),
  ]).useTitle('Category', { icon: 'categories' })
})

categories.view('list', (_, view) => {
  view.useTitle('Categories').useDescription('How your catalog is organised.')

  const rows = from('categories').all()
  return panel([
    table().setFields(categories.pick('name', 'slug', 'products')).withData(rows),
  ])
    .useTitle('All categories', { icon: 'categories' })
    .useDescription(`${rows.length} in total`)
})

export default categories
