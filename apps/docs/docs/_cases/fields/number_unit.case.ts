import { fields } from '@usebacklit/sdk'

export default () => {
  return fields.number('weight', {
    label: 'Weight',
    format: 'unit', // [!code highlight]
    unit: 'kilogram', // [!code highlight]
  })
}
