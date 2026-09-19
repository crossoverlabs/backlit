import { defineEnum } from './define_enum.ts'

export const newsletterStatus = defineEnum('newsletter_status', [
  // A draft waits on the editor, so it has the warning tone of the design.
  { value: 'draft', label: 'Draft', tone: 'warning' },
  { value: 'sending', label: 'Sending', tone: 'info' },
  { value: 'sent', label: 'Sent', tone: 'success' },
])

export const subscriberStatus = defineEnum('subscriber_status', [
  // Pending waits on the person to confirm, active is the state the app wants,
  // and unsubscribed is a settled choice rather than a failure.
  { value: 'pending', label: 'Pending', tone: 'warning' },
  { value: 'active', label: 'Active', tone: 'success' },
  { value: 'unsubscribed', label: 'Unsubscribed', tone: 'neutral' },
  // The provider reported these two. A send does not select them.
  { value: 'bounced', label: 'Bounced', tone: 'danger' },
  { value: 'complained', label: 'Complained', tone: 'danger' },
])

export const subscriberSource = defineEnum('subscriber_source', [
  { value: 'form', label: 'Signup form' },
  { value: 'manual', label: 'Added by the editor' },
])

export const deliveryProvider = defineEnum('delivery_provider', [
  { value: 'resend', label: 'Resend' },
  { value: 'simulator', label: 'Simulator' },
])

export const deliveryStatus = defineEnum('delivery_status', [
  { value: 'queued', label: 'Queued' },
  { value: 'sent', label: 'Sent', tone: 'info' },
  { value: 'delivered', label: 'Delivered', tone: 'success' },
  { value: 'bounced', label: 'Bounced', tone: 'danger' },
  { value: 'complained', label: 'Complained', tone: 'danger' },
  { value: 'failed', label: 'Failed', tone: 'danger' },
])

export const bounceType = defineEnum('bounce_type', [
  { value: 'hard', label: 'Hard bounce' },
  { value: 'soft', label: 'Soft bounce' },
])

export const deliveryEventType = defineEnum('delivery_event_type', [
  { value: 'sent', label: 'Sent' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'delayed', label: 'Delayed' },
  { value: 'bounced', label: 'Bounced' },
  { value: 'complained', label: 'Complained' },
  { value: 'opened', label: 'Opened' },
  { value: 'clicked', label: 'Clicked' },
  { value: 'failed', label: 'Failed' },
  { value: 'unsubscribed', label: 'Unsubscribed' },
])
