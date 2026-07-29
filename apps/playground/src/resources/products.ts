import { defineResource, fields, panel, table } from '@backlit/sdk'

import { from } from '../data/query.ts'

/**
 * The product catalog. It exercises the richer field kinds — a `ref` to the
 * categories resource, currency and integer numbers, a toned status badge, and a
 * relative date — so the renderer's primitives have something realistic to format.
 * Rows are read from `data/products.json` through the query language.
 */
const products = defineResource('products', [
  fields.number('id').useLabel('ID'),
  fields.text('name').useLabel('Product'),
  fields.text('sku').useLabel('SKU'),
  fields
    .ref('category', { resource: 'categories', displayKey: 'name', linkIdentifier: 'id' })
    .useLabel('Category'),
  fields.number('price').useLabel('Price').useFormat('currency'),
  fields.number('stock').useLabel('Stock').useFormat('integer'),
  fields
    .enum('status', [
      { value: 'active', label: 'Active', tone: 'success' },
      { value: 'draft', label: 'Draft', tone: 'warning' },
      { value: 'archived', label: 'Archived', tone: 'neutral' },
    ])
    .useLabel('Status')
    .useDisplayHint('badge'),
  fields.date('updatedAt').useLabel('Updated').useFormat('relative'),
])

products.view('list', (_, view) => {
  view.useTitle('Products').useDescription('Your catalog — everything available for sale.')

  const rows = from('products').sort('updatedAt', 'desc').all()

  return panel([
    table()
      .setColumns(products.pick('name', 'sku', 'category', 'status', 'updatedAt', 'stock', 'price'))
      .withData(rows),
  ]).useHeader('Catalogue', { icon: 'products', description: `${rows.length} products` })
})

export default products
