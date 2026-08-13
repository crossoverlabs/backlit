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
    .useLabel('Primary channel')
    // [!code highlight]
    .useCardinality('one'),
  fields
    .enum('channels', options)
    .useLabel('Channels')
    // [!code highlight]
    .useCardinality('many'),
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
