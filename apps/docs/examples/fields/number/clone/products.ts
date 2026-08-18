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
  datalist({ price: 149.5 }).setFields(
    products.pick('price')
  )
)

export default products
