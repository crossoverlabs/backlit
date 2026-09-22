import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const options = [
  { value: 'retail', label: 'Retail' },
  { value: 'wholesale', label: 'Wholesale' },
] as const

const customers = defineResource('customers', [
  fields.enum('primaryChannel', options, {
    label: 'Primary channel',
    // [!code highlight]
    cardinality: 'one',
  }),
  fields.enum('channels', options, {
    label: 'Channels',
    // [!code highlight]
    cardinality: 'many',
  }),
])

customers.view('detail').use(() =>
  blocks
    .datalist({
      primaryChannel: 'retail',
      channels: ['retail', 'wholesale'],
    })
    .setFields(customers.pick('primaryChannel', 'channels'))
)

export default customers
