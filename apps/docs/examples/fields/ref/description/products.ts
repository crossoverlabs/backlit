import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

import { categories } from './categories.ts'

const products = defineResource('products', [
  fields
    .ref('category', {
      to: () => categories,
      displayKey: 'name',
    })
    .useLabel('Category')
    // [!code highlight:3]
    .useDescription(
      'The catalogue group that owns this product.'
    ),
])

products.view('detail', () =>
  datalist()
    .setFields(products.pick('category'))
    .withData({ category: 'Lighting' })
)

export default products
