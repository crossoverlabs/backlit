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
  fields
    .ref('customers', {
      to: () => customers,
      displayKey: 'name',
      displayHint: linkTo(customerDetail),
    })
    .setLabel('Customers')
    .setDescription(
      'The customers connected to this order.'
    )
    .setInputHint(
      lookupVia(customerPicker, {
        display: ['name'],
        pick: 'id',
      })
    )
    .setCardinality('many'),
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
