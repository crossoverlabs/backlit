import {
  blocks,
  defineResource,
  fields,
  linkTo,
} from '@backlit/sdk'

import { categories, categoryDetail } from './categories.ts'

const category = fields.ref('category', () => categories, {
  label: 'Category',
  display: 'name',
})

const products = defineResource('products', [
  // [!code highlight:8]
  category.configure({
    display: fields.text('name').configure({
      link: linkTo(
        () => categoryDetail,
        (record: { id: number }) => [record.id]
      ),
    }),
  }),
])

products.view('detail').use(() =>
  blocks
    .datalist({
      category: { id: 7, name: 'Lighting' },
    })
    .setFields(products.pick('category'))
)

export default products
