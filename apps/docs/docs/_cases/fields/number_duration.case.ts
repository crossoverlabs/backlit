import { fields } from '@usebacklit/sdk'

export default () => {
  return fields.number('callLength', {
    label: 'Call length',
    format: 'duration', // [!code highlight]
  })
}
