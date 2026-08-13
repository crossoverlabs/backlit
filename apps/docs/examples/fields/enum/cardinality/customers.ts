import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const options = [
  { value: 'retail', label: 'Retail' },
  { value: 'wholesale', label: 'Wholesale' },
] as const

const customers = defineResource('customers', [
  fields
    .enum('primaryChannel', options)
    .setLabel('Primary channel')
    // [!code highlight]
    .setCardinality('one'),
  fields
    .enum('channels', options)
    .setLabel('Channels')
    // [!code highlight]
    .setCardinality('many'),
])

customers.view('detail', () =>
  datalist()
    .setFields(customers.pick('primaryChannel', 'channels'))
    .withData({
      primaryChannel: 'retail',
      channels: ['retail', 'wholesale'],
    })
)

export default customers
