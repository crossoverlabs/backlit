import { fields } from '@usebacklit/sdk'

export default () => {
  return fields.boolean('isPaid', {
    label: 'Paid',
    detailVariant: 'badge', // [!code highlight]
  })
}
