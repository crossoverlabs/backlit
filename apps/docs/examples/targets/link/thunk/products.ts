import {
  datalist,
  defineResource,
  fields,
  linkTo,
} from '@backlit/sdk'

import { categories, categoryDetail } from './categories.ts'

const products = defineResource('products', [
  fields.ref('category', () => categories, 'name', {
    // [!code highlight]
    displayVariant: linkTo(() => categoryDetail),
    label: 'Category',
  }),
])

products.view('detail', () =>
  datalist()
    .setFields(products.pick('category'))
    .withData({ category: { id: 7, name: 'Lighting' } })
)

export default products
