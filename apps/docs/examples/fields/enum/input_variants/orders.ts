import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const options = [
  { value: 'pending', label: 'Pending' },
  { value: 'shipped', label: 'Shipped' },
] as const

const orders = defineResource('orders', [
  fields.enum('selectStatus', options, {
    label: 'Select',
    // [!code highlight]
    inputVariant: 'select',
  }),
  fields.enum('radioStatus', options, {
    label: 'Radio',
    // [!code highlight]
    inputVariant: 'radio',
  }),
  fields.enum('checkboxStatus', options, {
    label: 'Checkboxes',
    // [!code highlight]
    inputVariant: 'checkboxes',
    cardinality: 'many',
  }),
])

orders.view('detail', () =>
  datalist()
    .setFields(
      orders.pick(
        'selectStatus',
        'radioStatus',
        'checkboxStatus'
      )
    )
    .withData({
      selectStatus: 'pending',
      radioStatus: 'shipped',
      checkboxStatus: ['pending', 'shipped'],
    })
)

export default orders
