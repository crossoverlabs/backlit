import { defineEnum } from './define_enum.ts'

export const newsletterStatus = defineEnum('newsletter_status', [
  // A draft is unfinished work and not a fault, so it stays neutral.
  { value: 'draft', label: 'Draft' },
])

export const subscriberStatus = defineEnum('subscriber_status', [
  // Pending waits on the person to confirm, active is the state the app wants,
  // and unsubscribed is a settled choice rather than a failure.
  { value: 'pending', label: 'Pending', tone: 'warning' },
  { value: 'active', label: 'Active', tone: 'success' },
  { value: 'unsubscribed', label: 'Unsubscribed', tone: 'neutral' },
])
