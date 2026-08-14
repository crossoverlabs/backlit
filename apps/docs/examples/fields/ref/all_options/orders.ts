import {
  datalist,
  defineResource,
  fields,
  linkTo,
  lookupVia,
} from '@backlit/sdk'

import {
  customerDetail,
  customerPicker,
  customers,
} from './customers.ts'

const orders = defineResource('orders', [
  // [!code highlight:17]
  fields.ref('customers', () => customers, 'name', {
    displayVariant: linkTo(customerDetail),
    label: 'Customers',
    description: 'The customers connected to this order.',
    inputVariant: lookupVia(customerPicker, {
      display: ['name'],
      pick: 'id',
    }),
    cardinality: 'many',
  }),
])

orders.view('detail', () =>
  datalist()
    .setFields(orders.pick('customers'))
    .withData({
      customers: [
        { id: 42, name: 'A. Customer' },
        { id: 43, name: 'B. Customer' },
      ],
    })
)

export default orders
