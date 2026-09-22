import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

import { categories } from './categories.ts'

const products = defineResource('products', [
  // [!code highlight:4]
  fields.ref('category', () => categories, {
    label: 'Category',
    display: 'name',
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
