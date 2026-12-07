import { fields } from '@usebacklit/sdk'

export default () => {
  return fields.text('name', {
    label: 'Customer',
    summaryVariant: 'plain', // [!code highlight]
  })
}
