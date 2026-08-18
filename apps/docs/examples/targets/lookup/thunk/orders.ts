import {
  datalist,
  defineResource,
  fields,
  lookupVia,
} from '@backlit/sdk'

import { customerPicker, customers } from './customers.ts'

const orders = defineResource('orders', [
  fields.ref('customer', () => customers, {
    label: 'Customer',
    display: 'name',
    // [!code highlight:3]
    inputVariant: lookupVia(() => customerPicker, {
      identity: 'id',
    }),
  }),
])

orders.view('detail', () =>
  datalist({
    customer: { id: 42, name: 'A. Customer' },
  }).setFields(orders.pick('customer'))
)

export default orders
