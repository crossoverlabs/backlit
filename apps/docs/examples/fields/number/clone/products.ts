import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const price = fields.number('price', {
  label: 'Price',
})
const products = defineResource('products', [
  // [!code highlight]
  price.configure({
    format: 'currency',
    currency: 'USD',
  }),
])

products
  .view('detail')
  .use(() =>
    blocks
      .datalist({ price: 149.5 })
      .setFields(products.pick('price'))
  )

export default products
