import {
  datalist,
  defineResource,
  fields,
  lookupVia,
} from '@backlit/sdk'

import { customerPicker, customers } from './customers.ts'

const orders = defineResource('orders', [
  fields
    .ref('customer', {
      to: () => customers,
      displayKey: 'name',
    })
    .useLabel('Customer')
    .useInputHint(
      // [!code highlight:4]
      lookupVia(customerPicker, {
        display: ['name', 'email'],
        pick: 'id',
      })
    ),
])

orders.view('detail', () =>
  datalist()
    .setFields(orders.pick('customer'))
    .withData({ customer: { id: 42, name: 'A. Customer' } })
)

export default orders
