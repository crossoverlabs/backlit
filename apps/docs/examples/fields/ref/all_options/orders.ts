import {
  blocks,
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
  // [!code highlight:16]
  fields.ref('customers', () => customers, {
    display: fields.text('name').configure({
      link: linkTo(
        () => customerDetail,
        (record: { id: number }) => [record.id]
      ),
    }),
    label: 'Customers',
    description: 'The customers connected to this order.',
    inputVariant: lookupVia(customerPicker, {
      value: 'id',
      label: 'name',
    }),
    cardinality: 'many',
  }),
])

orders.view('detail').use(() =>
  blocks
    .datalist({
      customers: [
        { id: 42, name: 'A. Customer' },
        { id: 43, name: 'B. Customer' },
      ],
    })
    .setFields(orders.pick('customers'))
)

export default orders
