import { fields } from '@usebacklit/sdk'

export default () => {
  return fields.text('notes', {
    label: 'Notes',
    detailVariant: 'plain', // [!code highlight]
  })
}
