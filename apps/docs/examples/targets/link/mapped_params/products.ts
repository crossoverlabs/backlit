import {
  datalist,
  defineResource,
  fields,
  linkTo,
} from '@backlit/sdk'

import { categories, categoryDetail } from './categories.ts'

const products = defineResource('products', [
  fields
    .ref('category', {
      to: () => categories,
      displayKey: 'name',
      // [!code highlight:3]
      displayHint: linkTo(categoryDetail, {
        params: { category: 'slug' },
      }),
    })
    .setLabel('Category'),
])

products.view('detail', () =>
  datalist()
    .setFields(products.pick('category'))
    .withData({
      category: { slug: 'lighting', name: 'Lighting' },
    })
)

export default products
