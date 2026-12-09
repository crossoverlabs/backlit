import { fields } from '@usebacklit/sdk'

export default () => {
  return fields.number('hours', {
    label: 'Weekly hours',
    inputVariant: 'slider', // [!code highlight]
    min: 0, // [!code highlight]
    max: 40, // [!code highlight]
    step: 5,
  })
}
