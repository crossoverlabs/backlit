import {
  datalist,
  defineResource,
  fields,
  lookupVia,
} from '@backlit/sdk'

import { addressPicker } from './addresses.ts'

const orders = defineResource('orders', [
  fields.text('postcode', {
    label: 'Postcode',
    // [!code highlight:5]
    inputVariant: lookupVia(addressPicker, {
      display: ['postcode', 'city'],
      pick: 'postcode',
      fill: { city: 'shipCity', country: 'shipCountry' },
    }),
  }),
])

orders.view('detail', () =>
  datalist()
    .setFields(orders.pick('postcode'))
    .withData({ postcode: 'SW1A 1AA' })
)

export default orders
