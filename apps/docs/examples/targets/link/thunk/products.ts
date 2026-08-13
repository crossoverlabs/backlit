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
      // [!code highlight]
      displayHint: linkTo(() => categoryDetail),
    })
    .useLabel('Category'),
])

products.view('detail', () =>
  datalist()
    .setFields(products.pick('category'))
    .withData({ category: { id: 7, name: 'Lighting' } })
)

export default products
