import { blocks } from '@usebacklit/sdk'

export default () => {
  return blocks.callout('Scheduled maintenance', {
    description: 'Billing exports will pause for 10 minutes on Sunday at 02:00 UTC.',
  })
}
