import { blocks } from '@usebacklit/sdk'

export default () => {
  return blocks.callout('Webhook delivery failing', {
    description: 'The last 5 attempts returned HTTP 500. Check your endpoint configuration.',
    tone: 'danger', // [!code highlight]
  })
}
