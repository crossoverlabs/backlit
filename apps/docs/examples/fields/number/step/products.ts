import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const products = defineResource('products', [
  fields.number('quantity', {
    label: 'Quantity',
    displayVariant: 'integer',
    // [!code highlight]
    step: 5,
  }),
])

products.view('detail', () =>
  datalist()
    .setFields(products.pick('quantity'))
    .withData({ quantity: 25 })
)

export default products
