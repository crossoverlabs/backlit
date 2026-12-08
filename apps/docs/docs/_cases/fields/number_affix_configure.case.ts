import { fields } from '@usebacklit/sdk'

export default () => {
  return fields
    .number('sets', {
      label: 'Sets',
      format: 'integer',
    })
    .configure((row: { sets: number }) => ({
      suffix: row.sets === 1 ? 'set' : 'sets', // [!code highlight]
    }))
}
