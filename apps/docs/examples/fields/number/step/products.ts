import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const products = defineResource('products', [
  fields.number('quantity', {
    label: 'Quantity',
    format: 'integer',
    // [!code highlight]
    step: 5,
  }),
])

products
  .view('detail')
  .use(() =>
    blocks
      .datalist({ quantity: 25 })
      .setFields(products.pick('quantity'))
  )

export default products
