import { fields } from '@usebacklit/sdk'

export default () => {
  return fields.text('plan', {
    label: 'Plan',
    summaryVariant: 'badge', // [!code highlight]
    tone: 'info', // [!code highlight]
  })
}
