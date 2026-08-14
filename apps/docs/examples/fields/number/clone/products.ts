import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const price = fields.number('price', {
  label: 'Price',
  displayVariant: 'decimal',
})
const products = defineResource('products', [
  // [!code highlight]
  price.configure({
    displayVariant: { kind: 'currency', currency: 'USD' },
  }),
])

products.view('detail', () =>
  datalist()
    .setFields(products.pick('price'))
    .withData({ price: 149.5 })
)

export default products
