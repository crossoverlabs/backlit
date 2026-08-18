import {
  datalist,
  defineResource,
  fields,
  linkTo,
} from '@backlit/sdk'

import { categories, categoryDetail } from './categories.ts'

const products = defineResource('products', [
  fields.ref('category', () => categories, {
    // [!code highlight:6]
    display: fields.text('name').configure({
      displayVariant: linkTo(
        categoryDetail,
        (record: { slug: string }) => [record.slug]
      ),
    }),
    label: 'Category',
  }),
])

products.view('detail', () =>
  datalist({
    category: { slug: 'lighting', name: 'Lighting' },
  }).setFields(products.pick('category'))
)

export default products
