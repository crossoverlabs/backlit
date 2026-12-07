import { fields } from '@usebacklit/sdk'

export default () => {
  return fields.number('hours', {
    label: 'Hours',
    min: 0,
    max: 40,
    allowOutOfRange: true, // [!code highlight]
  })
}
