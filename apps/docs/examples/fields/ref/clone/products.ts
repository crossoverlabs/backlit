import {
  datalist,
  defineResource,
  fields,
  linkTo,
} from '@backlit/sdk'

import { categories, categoryDetail } from './categories.ts'

const category = fields.ref(
  'category',
  () => categories,
  'name',
  { label: 'Category' }
)

const products = defineResource('products', [
  // [!code highlight]
  category.configure({
    displayVariant: linkTo(categoryDetail),
  }),
])

products.view('detail', () =>
  datalist()
    .setFields(products.pick('category'))
    .withData({ category: { id: 7, name: 'Lighting' } })
)

export default products
