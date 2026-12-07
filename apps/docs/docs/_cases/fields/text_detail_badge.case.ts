import { fields } from '@usebacklit/sdk'

export default () => {
  return fields.text('plan', {
    label: 'Plan',
    detailVariant: 'badge', // [!code highlight]
    tone: 'info', // [!code highlight]
  })
}
