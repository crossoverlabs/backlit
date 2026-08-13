import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const products = defineResource('products', [
  fields
    .number('quantity')
    .setLabel('Quantity')
    .setFormat('integer')
    // [!code highlight]
    .setStep(5),
])

products.view('detail', () =>
  datalist()
    .setFields(products.pick('quantity'))
    .withData({ quantity: 25 })
)

export default products
