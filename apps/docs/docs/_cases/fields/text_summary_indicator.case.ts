import { fields } from '@usebacklit/sdk'

export default () => {
  return fields.text('status', {
    label: 'Status',
    summaryVariant: 'indicator', // [!code highlight]
    tone: 'success', // [!code highlight]
  })
}
