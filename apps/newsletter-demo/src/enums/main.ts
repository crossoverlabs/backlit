import { defineEnum } from './define_enum.ts'

export const newsletterStatus = defineEnum('newsletter_status', [
  { value: 'draft', label: 'Draft' },
])

export const subscriberStatus = defineEnum('subscriber_status', [
  { value: 'pending', label: 'Pending' },
  { value: 'active', label: 'Active' },
  { value: 'unsubscribed', label: 'Unsubscribed' },
])
