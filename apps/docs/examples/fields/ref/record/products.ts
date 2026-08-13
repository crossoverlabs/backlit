import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

import { categories } from './categories.ts'

const products = defineResource('products', [
  // [!code highlight:6]
  fields
    .ref('category', {
      to: () => categories,
      displayKey: 'name',
    })
    .useLabel('Category'),
])

products.view('detail', () =>
  datalist()
    .setFields(products.pick('category'))
    .withData({
      category: {
        id: 7,
        name: 'Lighting',
        internalCode: 'CAT-7',
      },
    })
)

export default products
