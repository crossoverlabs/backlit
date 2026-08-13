import {
  callout,
  datalist,
  defineFilters,
  defineResource,
  fields,
  filters,
  linkTo,
  panel,
  table,
} from '@backlit/sdk'

import { from } from '../data/query.ts'
import categories, { categoryDetail } from './categories.ts'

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
    .ref('category', {
      to: () => categories,
      displayKey: 'name',
      displayHint: linkTo(() => categoryDetail),
    })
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

/**
 * One product, addressed by its declared param ([[0094]]). Exported because an
 * order line's `product` link targets it.
 */
export const productDetail = products.view('detail', { params: ['id'] }, (ctx, view) => {
  const product = from('products').where('id', Number(ctx.paramValues.id)).first()

  if (!product) {
    view.useTitle('Product not found')
    return callout(`No product with id ${ctx.paramValues.id}.`).useTone('warning')
  }

  view.useTitle(product.name as string).useDescription(product.sku as string)

  return panel([
    datalist()
      .setFields(products.pick('name', 'sku', 'category', 'price', 'stock'))
      .withData(product)
      .peers(['name', 'sku']),
  ]).useTitle('Product', { icon: 'products' })
})

/** One filter, so the bar draws the control inline rather than collapsing. */
const catalogueFilters = defineFilters([filters.text('search').useLabel('Search products')])

products.view('list', { filters: catalogueFilters }, (ctx, view) => {
  view.useTitle('Products').useDescription('Your catalog — everything available for sale.')

  const { search } = ctx.parseFilters(view.filters)

  const rows = from('products')
    .sort('updatedAt', 'desc')
    .all()
    .filter(
      (row) =>
        search === undefined ||
        String(row.name).toLowerCase().includes(search.toLowerCase()) ||
        String(row.sku).toLowerCase().includes(search.toLowerCase())
    )

  return panel([
    table()
      .setFields(products.pick('name', 'sku', 'category', 'status', 'updatedAt', 'stock', 'price'))
      .withData(rows),
  ])
    .useTitle('Catalogue', { icon: 'products' })
    .useDescription(`${rows.length} products`)
    .useFilters(view.filters)
})

export default products
