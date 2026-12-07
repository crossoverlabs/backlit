import { fields } from '@usebacklit/sdk'

export default () => {
  return fields.text('notes', {
    label: 'Notes',
    inputVariant: 'textarea', // [!code highlight]
  })
}
