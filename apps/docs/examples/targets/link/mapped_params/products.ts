import {
  blocks,
  defineResource,
  fields,
  linkTo,
} from '@backlit/sdk'

import { categories, categoryDetail } from './categories.ts'

const products = defineResource('products', [
  fields.ref('category', () => categories, {
    // [!code highlight:6]
    display: fields.text('name').configure({
      link: linkTo(
        categoryDetail,
        (record: { slug: string }) => [record.slug]
      ),
    }),
    label: 'Category',
  }),
])

products.view('detail').use(() =>
  blocks
    .datalist({
      category: { slug: 'lighting', name: 'Lighting' },
    })
    .setFields(products.pick('category'))
)

export default products
