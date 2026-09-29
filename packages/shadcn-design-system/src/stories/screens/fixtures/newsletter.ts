/**
 * Data for the newsletter screens. The shape follows Buttondown and
 * ConvertKit: subscribers, newsletters with a delivery report, and one
 * sender.
 *
 * A newsletter has little data: few fields and a few records. It is the
 * product that tests where a flat page is correct. The data is still not
 * made to look clean: some subscribers have no name, one subject is long and
 * has an emoji, and one newsletter has not been sent.
 *
 * All times are relative to `NOW`, so the screens show the same values on
 * every run.
 */

export const NOW = '2026-09-28T14:32:00.000Z'

function minutesAgo(minutes: number): string {
  return new Date(Date.parse(NOW) - minutes * 60_000).toISOString()
}

function minutesFromNow(minutes: number): string {
  return new Date(Date.parse(NOW) + minutes * 60_000).toISOString()
}

/* Subscribers */

export type SubscriberStatus = 'active' | 'unconfirmed' | 'unsubscribed' | 'bounced' | 'complained'

export type Subscriber = {
  id: string
  email: string
  name: string | null
  status: SubscriberStatus
  source: 'form' | 'import' | 'api' | 'manual'
  tags: string[]
  subscribedAt: string
  lastOpenedAt: string | null
}

export const subscribers: Subscriber[] = [
  {
    id: 'sub_01',
    email: 'hannah.lindqvist@example.se',
    name: 'Hannah Lindqvist',
    status: 'active',
    source: 'form',
    tags: ['founding-reader'],
    subscribedAt: minutesAgo(410_000),
    lastOpenedAt: minutesAgo(1_300),
  },
  {
    id: 'sub_02',
    email: 'd.mensah@example.com',
    name: null,
    status: 'active',
    source: 'import',
    tags: [],
    subscribedAt: minutesAgo(300_000),
    lastOpenedAt: null,
  },
  {
    id: 'sub_03',
    email: 'rohan+newsletters@example.in',
    name: 'Rohan',
    status: 'unconfirmed',
    source: 'form',
    tags: [],
    subscribedAt: minutesAgo(90),
    lastOpenedAt: null,
  },
  {
    id: 'sub_04',
    email: 'marie-claire.dubois-lefebvre@universite-exemple.fr',
    name: 'Marie-Claire Dubois-Lefebvre',
    status: 'unsubscribed',
    source: 'form',
    tags: ['paid'],
    subscribedAt: minutesAgo(250_000),
    lastOpenedAt: minutesAgo(40_000),
  },
  {
    id: 'sub_05',
    email: 'old-address@example-isp.net',
    name: 'Kai',
    status: 'bounced',
    source: 'import',
    tags: [],
    subscribedAt: minutesAgo(500_000),
    lastOpenedAt: null,
  },
  {
    id: 'sub_06',
    email: 'noah.w@example.com',
    name: 'Noah Williams',
    status: 'active',
    source: 'api',
    tags: ['paid', 'founding-reader'],
    subscribedAt: minutesAgo(120_000),
    lastOpenedAt: minutesAgo(1_290),
  },
  {
    id: 'sub_07',
    email: 'spamtrap-7@example.org',
    name: null,
    status: 'complained',
    source: 'import',
    tags: [],
    subscribedAt: minutesAgo(500_000),
    lastOpenedAt: null,
  },
]

/**
 * A long list of subscribers for the extreme state of a table: 2,000 rows
 * made from a fixed sequence, so every run gives the same rows.
 */
export function manySubscribers(count = 2_000): Subscriber[] {
  const statuses: SubscriberStatus[] = [
    'active',
    'active',
    'active',
    'active',
    'unsubscribed',
    'unconfirmed',
    'bounced',
  ]
  const sources: Subscriber['source'][] = ['form', 'form', 'import', 'api']

  return Array.from({ length: count }, (_, index) => ({
    id: `sub_${String(index + 100).padStart(5, '0')}`,
    email: `reader${index + 100}@example.com`,
    name: index % 3 === 0 ? null : `Reader ${index + 100}`,
    status: statuses[index % statuses.length] ?? 'active',
    source: sources[index % sources.length] ?? 'form',
    tags: index % 10 === 0 ? ['paid'] : [],
    subscribedAt: minutesAgo(index * 211 + 30),
    lastOpenedAt: index % 4 === 0 ? null : minutesAgo((index * 97) % 40_000),
  }))
}

/* Newsletters */

export type NewsletterStatus = 'draft' | 'scheduled' | 'sending' | 'sent'

export type Newsletter = {
  id: string
  subject: string
  preheader: string | null
  status: NewsletterStatus
  recipients: number | null
  opens: number | null
  clicks: number | null
  scheduledFor: string | null
  sentAt: string | null
  updatedAt: string
}

export const newsletters: Newsletter[] = [
  {
    id: 'nl_14',
    subject: 'Issue 14: What we learned from moving our queue off Redis',
    preheader: null,
    status: 'draft',
    recipients: null,
    opens: null,
    clicks: null,
    scheduledFor: null,
    sentAt: null,
    updatedAt: minutesAgo(25),
  },
  {
    id: 'nl_13',
    subject: 'Issue 13: 🎉 One year of the newsletter — and the three essays you read the most',
    preheader: 'Plus a small thank-you for founding readers.',
    status: 'scheduled',
    recipients: 1_184,
    opens: null,
    clicks: null,
    scheduledFor: minutesFromNow(1_100),
    sentAt: null,
    updatedAt: minutesAgo(300),
  },
  {
    id: 'nl_12',
    subject: 'Issue 12: Boring technology, again',
    preheader: 'Why we still pick Postgres first.',
    status: 'sent',
    recipients: 1_171,
    opens: 684,
    clicks: 91,
    scheduledFor: null,
    sentAt: minutesAgo(10_200),
    updatedAt: minutesAgo(10_200),
  },
  {
    id: 'nl_11',
    subject: 'Issue 11: Notes from a conference',
    preheader: null,
    status: 'sent',
    recipients: 1_149,
    opens: 598,
    clicks: 44,
    scheduledFor: null,
    sentAt: minutesAgo(30_300),
    updatedAt: minutesAgo(30_300),
  },
]

/** The sent newsletter for the newsletter screen, with its delivery report. */
export const sentNewsletter = {
  id: 'nl_12',
  subject: 'Issue 12: Boring technology, again',
  preheader: 'Why we still pick Postgres first.',
  from: 'Anika from Field Notes <anika@fieldnotes.example.com>',
  replyTo: null,
  sentAt: minutesAgo(10_200),
  segment: 'All active subscribers',
  delivery: {
    recipients: 1_171,
    delivered: 1_158,
    bounced: 9,
    complained: 1,
    unsubscribed: 3,
    opened: 684,
    clicked: 91,
  },
  topLinks: [
    { url: 'https://fieldnotes.example.com/essays/boring-technology', clicks: 52 },
    { url: 'https://www.postgresql.org/docs/current/release-17.html', clicks: 19 },
    {
      url: 'https://fieldnotes.example.com/essays/boring-technology#the-cost-of-new-things-in-a-small-team',
      clicks: 11,
    },
    { url: 'https://fieldnotes.example.com/subscribe?ref=issue-12', clicks: 6 },
    { url: 'mailto:anika@fieldnotes.example.com', clicks: 3 },
  ],
  body: 'Every year someone asks why we still pick Postgres first. The short answer: we know how it fails.\n\nThis issue is about the cost of new things in a small team, and about the three times we did pick something new.',
}

/* Sender */

export const sender = {
  fromName: 'Anika from Field Notes',
  fromEmail: 'anika@fieldnotes.example.com',
  replyTo: null,
  domain: 'fieldnotes.example.com',
  domainVerified: true,
  dkim: 'verified',
  spf: 'verified',
  dmarc: 'missing',
  postalAddress: 'Field Notes, Karl-Marx-Allee 90, 10243 Berlin, Germany',
  footer: null,
}

/* Overview */

export const newsletterTotals = {
  activeSubscribers: 1_184,
  activeSubscribersPrior: 1_149,
  openRate: 0.59,
  openRatePrior: 0.52,
  clickRate: 0.078,
  clickRatePrior: 0.038,
}
