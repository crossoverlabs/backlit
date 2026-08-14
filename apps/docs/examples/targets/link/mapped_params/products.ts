import {
  datalist,
  defineResource,
  fields,
  linkTo,
} from '@backlit/sdk'

import { categories, categoryDetail } from './categories.ts'

const products = defineResource('products', [
  fields.ref('category', () => categories, 'name', {
    // [!code highlight:3]
    displayVariant: linkTo(categoryDetail, {
      params: { category: 'slug' },
    }),
    label: 'Category',
  }),
])

products.view('detail', () =>
  datalist()
    .setFields(products.pick('category'))
    .withData({
      category: { slug: 'lighting', name: 'Lighting' },
    })
)

export default products
