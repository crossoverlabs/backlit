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
  fields
    .enum('selectStatus', options)
    .useLabel('Select')
    // [!code highlight]
    .useInputHint('select'),
  fields
    .enum('radioStatus', options)
    .useLabel('Radio')
    // [!code highlight]
    .useInputHint('radio'),
  fields
    .enum('checkboxStatus', options)
    .useLabel('Checkboxes')
    // [!code highlight]
    .useInputHint('checkboxes')
    .useCardinality('many'),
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
