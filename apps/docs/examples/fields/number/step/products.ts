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
  datalist({ quantity: 25 }).setFields(
    products.pick('quantity')
  )
)

export default products
