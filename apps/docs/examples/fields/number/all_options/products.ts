import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const products = defineResource('products', [
  // [!code highlight:6]
  fields.number('price', {
    label: 'Price',
    description: 'The current price before tax.',
    format: 'currency',
    currency: 'USD',
    step: 0.01,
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
