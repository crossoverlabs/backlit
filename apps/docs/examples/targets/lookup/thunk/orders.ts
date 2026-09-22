import {
  blocks,
  defineResource,
  fields,
  lookupVia,
} from '@backlit/sdk'

import { customerPicker, customers } from './customers.ts'

const orders = defineResource('orders', [
  fields.ref('customer', () => customers, {
    label: 'Customer',
    display: 'name',
    // [!code highlight:4]
    inputVariant: lookupVia(() => customerPicker, {
      value: 'id',
      label: 'name',
    }),
  }),
])

orders.view('detail').use(() =>
  blocks
    .datalist({
      customer: { id: 42, name: 'A. Customer' },
    })
    .setFields(orders.pick('customer'))
)

export default orders
