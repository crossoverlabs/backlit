import { fields } from '@usebacklit/sdk'

export default () => {
  return fields
    .number('speed', {
      label: 'Speed',
      format: 'unit',
    })
    .configure((row: { isMetric: boolean }) => ({
      unit: row.isMetric ? 'kilometer-per-hour' : 'mile-per-hour', // [!code highlight]
    }))
}
