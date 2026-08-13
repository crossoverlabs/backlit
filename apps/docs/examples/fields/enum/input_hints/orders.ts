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
    .setLabel('Select')
    // [!code highlight]
    .setInputHint('select'),
  fields
    .enum('radioStatus', options)
    .setLabel('Radio')
    // [!code highlight]
    .setInputHint('radio'),
  fields
    .enum('checkboxStatus', options)
    .setLabel('Checkboxes')
    // [!code highlight]
    .setInputHint('checkboxes')
    .setCardinality('many'),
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
