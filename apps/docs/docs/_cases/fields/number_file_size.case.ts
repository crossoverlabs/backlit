import { fields } from '@usebacklit/sdk'

export default () => {
  return fields.number('size', {
    label: 'File size',
    format: 'fileSize', // [!code highlight]
  })
}
