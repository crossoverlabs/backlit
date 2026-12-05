import { fields } from '@usebacklit/sdk'
import './sdk.ts'

export default () => {
  return fields.boolean('isPaid', {
    label: 'Paid',
    printVariant: 'yes_no', // [!code highlight]
  })
}
