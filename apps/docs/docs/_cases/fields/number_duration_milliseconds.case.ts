import { fields } from '@usebacklit/sdk'

export default () => {
  return fields.number('latency', {
    label: 'Response time',
    format: 'duration',
    storedUnit: 'millisecond', // [!code highlight]
    inputUnit: 'second', // [!code highlight]
  })
}
