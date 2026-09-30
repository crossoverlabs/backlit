import type { IndicatorTone } from '../../components/ui/indicator.tsx'
import {
  agents,
  companies,
  people,
  type SlaTarget,
  type StatusCategory,
  type Ticket,
  type TicketPriority,
  type TicketStatus,
} from './fixtures/support_desk.ts'

/*
 * The labels, the looks and the lookups that the support desk screens share.
 */

/** The person who looks at the screens. "Me" in the Assignee filter is this agent. */
export const ME = 'ag_01'

export const statusLabels: Record<TicketStatus, string> = {
  'new': 'New',
  'open': 'Open',
  'pending': 'Pending',
  'on-hold': 'On hold',
  'solved': 'Solved',
  'closed': 'Closed',
  'awaiting-engineering': 'Awaiting engineering',
  'awaiting-customer': 'Awaiting customer',
  'escalated': 'Escalated',
  'refund-requested': 'Refund requested',
  'bug-confirmed': 'Bug confirmed',
  'spam': 'Spam',
}

/** The badge of a status takes the colour of its segment. */
export const statusVariant: Record<
  StatusCategory,
  'info' | 'warning' | 'secondary' | 'success' | 'outline'
> = {
  'open': 'info',
  'pending': 'warning',
  'on-hold': 'secondary',
  'solved': 'success',
  'spam': 'outline',
}

export const priorities: { value: TicketPriority; label: string; tone: IndicatorTone }[] = [
  { value: 'urgent', label: 'Urgent', tone: 'danger' },
  { value: 'high', label: 'High', tone: 'warning' },
  { value: 'normal', label: 'Normal', tone: 'neutral' },
  { value: 'low', label: 'Low', tone: 'neutral' },
]

export const channels: { value: Ticket['channel']; label: string }[] = [
  { value: 'email', label: 'Email' },
  { value: 'chat', label: 'Chat' },
  { value: 'web-form', label: 'Web form' },
  { value: 'phone', label: 'Phone' },
  { value: 'api', label: 'API' },
]

export const slaLabels: Record<SlaTarget, string> = {
  'first-reply': 'First reply',
  'next-reply': 'Next reply',
  'resolution': 'Resolution',
}

export function agentOf(id: string | null) {
  return agents.find((agent) => agent.id === id) ?? null
}

export function personOf(id: string) {
  return people.find((person) => person.id === id) ?? null
}

export function companyOf(id: string | null) {
  return companies.find((company) => company.id === id) ?? null
}

/** Two letters for an avatar: the first letters of the first and the last name. */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/)
  const first = words[0] ?? ''
  const last = words.length > 1 ? (words[words.length - 1] ?? '') : ''
  return `${Array.from(first)[0] ?? ''}${Array.from(last)[0] ?? ''}`.toUpperCase()
}
