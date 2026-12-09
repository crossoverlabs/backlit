import { fields } from '@usebacklit/sdk'

export default () => {
  return fields.number('quota', {
    label: 'Storage quota',
    format: 'fileSize',
    binary: true, // [!code highlight]
    inputUnit: 'gigabyte', // [!code highlight]
  })
}
