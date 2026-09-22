import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

import { categories } from './categories.ts'

const products = defineResource('products', [
  fields.ref('category', () => categories, {
    label: 'Category',
    display: 'name',
    // [!code highlight:2]
    description:
      'The catalogue group that owns this product.',
  }),
])

products
  .view('detail')
  .use(() =>
    blocks
      .datalist({ category: { name: 'Lighting' } })
      .setFields(products.pick('category'))
  )

export default products
