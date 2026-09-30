/**
 * Data for the support desk screens. The shape follows Zendesk and Help
 * Scout: tickets with a status, a priority, an assignee and an SLA; a
 * conversation of public replies and internal notes; and the companies and
 * people who write in.
 *
 * The data is not made to look clean. Names come from many languages and
 * some are long. Subjects wrap. Many optional values are empty. Money is in
 * several currencies. One company has 40 fields, and one ticket has a
 * conversation of 200 messages.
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

/* Team */

/** The teams of the desk. A ticket goes to one team, and an agent is in any number. */
export const teams = ['Tier 1', 'Tier 2', 'Billing', 'Enterprise', 'Integrations']

/** Online and away are what an agent sets; offline means no open session. */
export type Presence = 'online' | 'away' | 'offline'

export type Agent = {
  id: string
  name: string
  email: string
  role: 'admin' | 'agent' | 'light-agent'
  groups: string[]
  avatarUrl: string | null
  presence: Presence
  openTickets: number
  lastActiveAt: string | null
}

export const agents: Agent[] = [
  {
    id: 'ag_01',
    name: 'Priya Raghunathan',
    email: 'priya@acme-support.example.com',
    role: 'admin',
    groups: ['Tier 2', 'Billing'],
    avatarUrl: null,
    presence: 'online',
    openTickets: 14,
    lastActiveAt: minutesAgo(0.5),
  },
  {
    id: 'ag_02',
    name: 'Tomás Echeverría',
    email: 'tomas@acme-support.example.com',
    role: 'agent',
    groups: ['Tier 1'],
    avatarUrl: null,
    presence: 'online',
    openTickets: 31,
    lastActiveAt: minutesAgo(2),
  },
  {
    id: 'ag_03',
    name: 'Mei-Ling Oyelaran-Whitfield',
    email: 'meiling.oyelaran-whitfield@acme-support.example.com',
    role: 'agent',
    groups: ['Tier 1', 'Tier 2', 'Enterprise', 'Integrations'],
    avatarUrl: null,
    presence: 'offline',
    openTickets: 0,
    lastActiveAt: minutesAgo(21_600),
  },
  {
    id: 'ag_04',
    name: 'Jonas Berg',
    email: 'jonas@acme-support.example.com',
    role: 'agent',
    groups: ['Billing'],
    avatarUrl: null,
    presence: 'away',
    openTickets: 9,
    lastActiveAt: minutesAgo(48),
  },
  {
    id: 'ag_05',
    name: 'Aditi',
    email: 'aditi@acme-support.example.com',
    role: 'light-agent',
    groups: [],
    avatarUrl: null,
    presence: 'online',
    openTickets: 0,
    lastActiveAt: null,
  },
]

/* Companies */

export type Company = {
  id: string
  name: string
  domain: string | null
  plan: 'Free' | 'Starter' | 'Growth' | 'Scale' | 'Enterprise'
  mrr: { amount: number; currency: 'USD' | 'EUR' | 'GBP' | 'INR' | 'JPY' | 'BRL' } | null
  seats: number | null
  country: string | null
  owner: string | null
  health: 'good' | 'at-risk' | 'churning' | null
  openTickets: number
  createdAt: string
}

export const companies: Company[] = [
  {
    id: 'co_1001',
    name: 'Northwind Traders',
    domain: 'northwind-traders.example.com',
    plan: 'Enterprise',
    mrr: { amount: 18_400, currency: 'USD' },
    seats: 420,
    country: 'United States',
    owner: 'ag_01',
    health: 'at-risk',
    openTickets: 7,
    createdAt: minutesAgo(820_000),
  },
  {
    id: 'co_1002',
    name: 'Bluefin Logistics International Freight & Customs Brokerage GmbH',
    domain: 'bluefin-logistics.example.de',
    plan: 'Scale',
    mrr: { amount: 4_250, currency: 'EUR' },
    seats: 86,
    country: 'Germany',
    owner: 'ag_04',
    health: 'good',
    openTickets: 2,
    createdAt: minutesAgo(410_000),
  },
  {
    id: 'co_1003',
    name: 'Kestrel Labs',
    domain: 'kestrel-labs.example.net',
    plan: 'Growth',
    mrr: { amount: 640, currency: 'GBP' },
    seats: 12,
    country: 'United Kingdom',
    owner: null,
    health: null,
    openTickets: 1,
    createdAt: minutesAgo(96_000),
  },
  {
    id: 'co_1004',
    name: 'Sahyadri Agro Producers Co-operative',
    domain: 'sahyadri-agro.example.in',
    plan: 'Growth',
    mrr: { amount: 49_900, currency: 'INR' },
    seats: 30,
    country: 'India',
    owner: 'ag_01',
    health: 'good',
    openTickets: 0,
    createdAt: minutesAgo(52_000),
  },
  {
    id: 'co_1005',
    name: '株式会社ミナト精機',
    domain: 'minato-seiki.example.jp',
    plan: 'Scale',
    mrr: { amount: 612_000, currency: 'JPY' },
    seats: 140,
    country: 'Japan',
    owner: 'ag_03',
    health: 'churning',
    openTickets: 4,
    createdAt: minutesAgo(640_000),
  },
  {
    id: 'co_1006',
    name: 'Casa Aurora Móveis',
    domain: null,
    plan: 'Starter',
    mrr: { amount: 249, currency: 'BRL' },
    seats: 3,
    country: 'Brazil',
    owner: null,
    health: null,
    openTickets: 1,
    createdAt: minutesAgo(4_300),
  },
  {
    id: 'co_1007',
    name: 'gmail.com',
    domain: 'gmail.com',
    plan: 'Free',
    mrr: null,
    seats: null,
    country: null,
    owner: null,
    health: null,
    openTickets: 23,
    createdAt: minutesAgo(900_000),
  },
]

/**
 * One company with every field a CRM-connected help desk shows: 40 fields,
 * many of them empty, for the record screen in its extreme state.
 */
export const companyDetail = {
  id: 'co_1001',
  name: 'Northwind Traders',
  legalName: 'Northwind Traders Holdings, Inc.',
  domain: 'northwind-traders.example.com',
  otherDomains: ['northwind.example.co.uk', 'nwt-mail.example.com'],
  plan: 'Enterprise',
  billingCycle: 'Annual',
  mrr: { amount: 18_400, currency: 'USD' },
  arr: { amount: 220_800, currency: 'USD' },
  contractStart: '2024-03-01',
  contractEnd: '2027-02-28',
  renewalDate: '2027-02-28',
  autoRenew: false,
  paymentTerms: 'Net 45',
  poNumber: 'PO-NWT-2026-00417',
  seats: 420,
  seatsUsed: 438,
  country: 'United States',
  region: 'NA-West',
  timezone: 'America/Los_Angeles',
  address: '1200 Harbor Point Blvd, Suite 400, Oakland, CA 94607',
  phone: '+1 510 555 0142',
  industry: 'Wholesale distribution',
  employees: '1,001–5,000',
  owner: 'ag_01',
  accountExecutive: 'Dana Whitlock',
  successManager: null,
  health: 'at-risk',
  healthReason:
    'Seat usage is above the contract. Two P1 tickets in 30 days. The champion left the company in August.',
  nps: 6,
  csat90d: 0.82,
  firstResponseTarget: '1 hour',
  sla: 'Enterprise 24/7',
  supportTier: 'Premium',
  language: 'English',
  tags: ['enterprise', 'sso', 'webhooks', 'renewal-2027', 'exec-sponsor-needed'],
  sso: 'Okta (SAML)',
  dataRegion: 'US',
  hipaa: false,
  notes: null,
  salesforceId: '0015g00000XyZ12AAB',
  stripeCustomerId: 'cus_Q8xYzLkdIwHu7i',
  createdAt: minutesAgo(820_000),
  updatedAt: minutesAgo(35),
}

/* People */

export type Person = {
  id: string
  name: string | null
  email: string
  phone: string | null
  company: string | null
  title: string | null
  locale: string
  /** An IANA time zone; the Customer page shows the local time from it. */
  timezone: string | null
  tags: string[]
  tickets: number
  lastSeenAt: string | null
}

export const people: Person[] = [
  {
    id: 'pe_2001',
    name: 'Rachel Okonkwo',
    email: 'rachel.okonkwo@northwind-traders.example.com',
    phone: '+1 510 555 0199',
    company: 'co_1001',
    title: 'Director of Platform Engineering',
    locale: 'en-US',
    timezone: 'America/Los_Angeles',
    tags: ['champion', 'technical', 'enterprise-admin'],
    tickets: 38,
    lastSeenAt: minutesAgo(12),
  },
  {
    id: 'pe_2002',
    name: 'Friedrich-Wilhelm Hohenstein-Brandt',
    email: 'fw.hohenstein-brandt@bluefin-logistics.example.de',
    phone: null,
    company: 'co_1002',
    title: 'Leiter IT-Infrastruktur und Zollabwicklungssysteme',
    locale: 'de-DE',
    timezone: 'Europe/Berlin',
    tags: [],
    tickets: 5,
    lastSeenAt: minutesAgo(2_900),
  },
  {
    id: 'pe_2003',
    name: null,
    email: 'noreply+billing-alerts@kestrel-labs.example.net',
    phone: null,
    company: 'co_1003',
    title: null,
    locale: 'en-GB',
    timezone: null,
    tags: ['automated-sender'],
    tickets: 312,
    lastSeenAt: null,
  },
  {
    id: 'pe_2004',
    name: '佐藤 健太',
    email: 'k.sato@minato-seiki.example.jp',
    phone: '+81 3-5555-0123',
    company: 'co_1005',
    title: '情報システム部 課長',
    locale: 'ja-JP',
    timezone: 'Asia/Tokyo',
    tags: ['billing-contact', 'churn-risk'],
    tickets: 11,
    lastSeenAt: minutesAgo(600),
  },
  {
    id: 'pe_2005',
    name: 'Lucas',
    email: 'lucas.casaaurora@gmail.com',
    phone: '+55 11 95555-0188',
    company: 'co_1006',
    title: null,
    locale: 'pt-BR',
    timezone: 'America/Sao_Paulo',
    tags: [],
    tickets: 2,
    lastSeenAt: minutesAgo(45),
  },
  {
    id: 'pe_2006',
    name: 'sam',
    email: 'sam.k.1987@gmail.com',
    phone: null,
    company: 'co_1007',
    title: null,
    locale: 'en',
    timezone: null,
    tags: [],
    tickets: 1,
    lastSeenAt: minutesAgo(3),
  },
]

/** Notes that agents keep on a customer, newest first. */
export const customerNotes = [
  {
    id: 'note_1',
    author: 'ag_01',
    body: 'Rachel owns the webhook integration. Loop her in on every platform incident, not only the ones she reports.',
    at: minutesAgo(1_380),
  },
  {
    id: 'note_2',
    author: 'ag_04',
    body: 'Asked for invoices in EUR in 2025. We said no; the contract is in USD.',
    at: minutesAgo(310_000),
  },
]

/* Tickets */

/**
 * The statuses of a desk with custom statuses. Six are the standard ones;
 * the others are what a real team adds after a year.
 */
export type TicketStatus =
  | 'new'
  | 'open'
  | 'pending'
  | 'on-hold'
  | 'solved'
  | 'closed'
  | 'awaiting-engineering'
  | 'awaiting-customer'
  | 'escalated'
  | 'refund-requested'
  | 'bug-confirmed'
  | 'spam'

/**
 * The category of each status, as in Zendesk: a custom status belongs to one
 * of the standard ones. The status segments of the Tickets page count by
 * category; spam has no segment.
 */
export type StatusCategory = 'open' | 'pending' | 'on-hold' | 'solved' | 'spam'

export const statusCategory: Record<TicketStatus, StatusCategory> = {
  'new': 'open',
  'open': 'open',
  'escalated': 'open',
  'refund-requested': 'open',
  'pending': 'pending',
  'awaiting-customer': 'pending',
  'on-hold': 'on-hold',
  'awaiting-engineering': 'on-hold',
  'bug-confirmed': 'on-hold',
  'solved': 'solved',
  'closed': 'solved',
  'spam': 'spam',
}

export type TicketPriority = 'urgent' | 'high' | 'normal' | 'low'

export type SlaTarget = 'first-reply' | 'next-reply' | 'resolution'

export type Ticket = {
  id: number
  subject: string
  status: TicketStatus
  priority: TicketPriority | null
  channel: 'email' | 'chat' | 'web-form' | 'api' | 'phone'
  requester: string
  company: string | null
  assignee: string | null
  group: string | null
  tags: string[]
  createdAt: string
  updatedAt: string
  firstResponseAt: string | null
  /** The nearest SLA target that is not met, and when it is due. */
  slaTarget: SlaTarget | null
  slaDueAt: string | null
  slaBreached: boolean
  replies: number
  satisfaction: 'good' | 'bad' | null
}

export const tickets: Ticket[] = [
  {
    id: 48213,
    subject: 'Webhooks stopped arriving after the 26 Sep maintenance window',
    status: 'escalated',
    priority: 'urgent',
    channel: 'email',
    requester: 'pe_2001',
    company: 'co_1001',
    assignee: 'ag_01',
    group: 'Tier 2',
    tags: ['webhooks', 'p1', 'enterprise', 'incident-2026-09-26'],
    createdAt: minutesAgo(1_460),
    updatedAt: minutesAgo(12),
    firstResponseAt: minutesAgo(1_452),
    slaTarget: 'resolution',
    slaDueAt: minutesAgo(20),
    slaBreached: true,
    replies: 17,
    satisfaction: null,
  },
  {
    id: 48219,
    subject:
      'Re: Re: Fwd: Invoice INV-2026-0931 shows 438 seats but our contract says 420 — can you please correct this before our finance team closes the quarter on Friday?',
    status: 'refund-requested',
    priority: 'high',
    channel: 'email',
    requester: 'pe_2001',
    company: 'co_1001',
    assignee: 'ag_04',
    group: 'Billing',
    tags: ['billing', 'seats', 'renewal-2027'],
    createdAt: minutesAgo(700),
    updatedAt: minutesAgo(35),
    firstResponseAt: minutesAgo(640),
    slaTarget: 'next-reply',
    slaDueAt: minutesFromNow(85),
    slaBreached: false,
    replies: 6,
    satisfaction: null,
  },
  {
    id: 48220,
    subject: 'Zollanmeldung-Export schlägt bei mehr als 999 Positionen fehl',
    status: 'awaiting-engineering',
    priority: 'high',
    channel: 'web-form',
    requester: 'pe_2002',
    company: 'co_1002',
    assignee: 'ag_03',
    group: 'Integrations',
    tags: ['export', 'bug', 'de'],
    createdAt: minutesAgo(2_950),
    updatedAt: minutesAgo(2_900),
    firstResponseAt: minutesAgo(2_880),
    slaTarget: null,
    slaDueAt: null,
    slaBreached: false,
    replies: 3,
    satisfaction: null,
  },
  {
    id: 48222,
    subject: '[Automated] Payment failed for invoice #KL-00331',
    status: 'new',
    priority: null,
    channel: 'api',
    requester: 'pe_2003',
    company: 'co_1003',
    assignee: null,
    group: null,
    tags: [],
    createdAt: minutesAgo(8),
    updatedAt: minutesAgo(8),
    firstResponseAt: null,
    slaTarget: 'first-reply',
    slaDueAt: minutesFromNow(52),
    slaBreached: false,
    replies: 0,
    satisfaction: null,
  },
  {
    id: 48201,
    subject: 'CSVエクスポートで日本語が文字化けする',
    status: 'bug-confirmed',
    priority: 'normal',
    channel: 'email',
    requester: 'pe_2004',
    company: 'co_1005',
    assignee: 'ag_03',
    group: 'Tier 2',
    tags: ['export', 'encoding', 'ja'],
    createdAt: minutesAgo(8_700),
    updatedAt: minutesAgo(600),
    firstResponseAt: minutesAgo(8_620),
    slaTarget: null,
    slaDueAt: null,
    slaBreached: false,
    replies: 9,
    satisfaction: null,
  },
  {
    id: 48224,
    subject: 'oi, não consigo acessar minha conta',
    status: 'open',
    priority: 'normal',
    channel: 'chat',
    requester: 'pe_2005',
    company: 'co_1006',
    assignee: 'ag_02',
    group: 'Tier 1',
    tags: ['login', 'pt'],
    createdAt: minutesAgo(45),
    updatedAt: minutesAgo(40),
    firstResponseAt: minutesAgo(44),
    slaTarget: 'next-reply',
    slaDueAt: minutesFromNow(200),
    slaBreached: false,
    replies: 2,
    satisfaction: null,
  },
  {
    id: 48225,
    subject: 'help',
    status: 'pending',
    priority: 'low',
    channel: 'email',
    requester: 'pe_2006',
    company: 'co_1007',
    assignee: 'ag_02',
    group: 'Tier 1',
    tags: [],
    createdAt: minutesAgo(30),
    updatedAt: minutesAgo(3),
    firstResponseAt: minutesAgo(25),
    slaTarget: null,
    slaDueAt: null,
    slaBreached: false,
    replies: 1,
    satisfaction: null,
  },
  {
    id: 48190,
    subject: 'How do I rotate the SSO signing certificate?',
    status: 'solved',
    priority: 'normal',
    channel: 'web-form',
    requester: 'pe_2001',
    company: 'co_1001',
    assignee: 'ag_02',
    group: 'Tier 1',
    tags: ['sso', 'how-to'],
    createdAt: minutesAgo(14_000),
    updatedAt: minutesAgo(12_600),
    firstResponseAt: minutesAgo(13_950),
    slaTarget: null,
    slaDueAt: null,
    slaBreached: false,
    replies: 4,
    satisfaction: 'good',
  },
  {
    id: 48102,
    subject: 'Still waiting. This is the third time I ask.',
    status: 'closed',
    priority: 'high',
    channel: 'email',
    requester: 'pe_2004',
    company: 'co_1005',
    assignee: 'ag_04',
    group: 'Billing',
    tags: ['billing', 'escalation', 'churn-risk'],
    createdAt: minutesAgo(60_000),
    updatedAt: minutesAgo(41_000),
    firstResponseAt: minutesAgo(57_100),
    slaTarget: null,
    slaDueAt: null,
    slaBreached: true,
    replies: 22,
    satisfaction: 'bad',
  },
  {
    id: 48226,
    subject: 'Congratulations! You have been selected for an exclusive offer',
    status: 'spam',
    priority: null,
    channel: 'email',
    requester: 'pe_2006',
    company: null,
    assignee: null,
    group: null,
    tags: [],
    createdAt: minutesAgo(2),
    updatedAt: minutesAgo(1),
    firstResponseAt: null,
    slaTarget: null,
    slaDueAt: null,
    slaBreached: false,
    replies: 0,
    satisfaction: null,
  },
  {
    id: 48211,
    subject: 'Feature request: let us set a different SLA for each group',
    status: 'on-hold',
    priority: 'low',
    channel: 'web-form',
    requester: 'pe_2002',
    company: 'co_1002',
    assignee: 'ag_01',
    group: 'Tier 2',
    tags: ['feature-request'],
    createdAt: minutesAgo(20_000),
    updatedAt: minutesAgo(9_000),
    firstResponseAt: minutesAgo(19_500),
    slaTarget: null,
    slaDueAt: null,
    slaBreached: false,
    replies: 2,
    satisfaction: null,
  },
  {
    id: 48227,
    subject: 'Can you send the SOC 2 report?',
    status: 'awaiting-customer',
    priority: 'normal',
    channel: 'email',
    requester: 'pe_2002',
    company: 'co_1002',
    assignee: 'ag_05',
    group: null,
    tags: ['security', 'nda-required'],
    createdAt: minutesAgo(300),
    updatedAt: minutesAgo(280),
    firstResponseAt: minutesAgo(290),
    slaTarget: null,
    slaDueAt: null,
    slaBreached: false,
    replies: 1,
    satisfaction: null,
  },
]

/**
 * A long list of tickets for the extreme state of a table, made from a fixed
 * sequence, so every run gives the same rows. The ids count down from 48200.
 */
export function manyTickets(count = 1_000): Ticket[] {
  const statuses: TicketStatus[] = [
    'open',
    'pending',
    'solved',
    'solved',
    'closed',
    'new',
    'on-hold',
  ]
  const priorities: (TicketPriority | null)[] = ['normal', 'normal', 'low', 'high', null, 'urgent']
  const subjects = [
    'Cannot log in after password reset',
    'Invoice shows the wrong billing address',
    'API returns 429 even under the documented rate limit for the Growth plan',
    'How do I add a teammate?',
    'Export is empty',
    'Webhook signature does not match when the body has unicode characters',
  ]

  return Array.from({ length: count }, (_, index) => {
    const status = statuses[index % statuses.length] ?? 'open'
    const person = people[index % people.length]
    const waiting = status === 'open' || status === 'new'
    // Due from 60 minutes ago to 3 hours from now, so some targets are breached.
    // A waiting ticket was last updated 4 hours before its target.
    const dueIn = ((index * 13) % 240) - 60
    const updatedAgo = waiting ? 240 - dueIn : index * 37
    return {
      id: 48_200 - index,
      subject: subjects[index % subjects.length] ?? 'Question',
      status,
      priority: priorities[index % priorities.length] ?? null,
      channel: index % 4 === 0 ? 'chat' : 'email',
      requester: person?.id ?? 'pe_2006',
      company: person?.company ?? null,
      assignee: status === 'new' ? null : (agents[index % agents.length]?.id ?? null),
      group: status === 'new' ? null : 'Tier 1',
      tags: index % 3 === 0 ? ['billing'] : [],
      createdAt: minutesAgo(updatedAgo + 60 + (index % 5) * 1_440),
      updatedAt: minutesAgo(updatedAgo),
      firstResponseAt: status === 'new' ? null : minutesAgo(updatedAgo + 30),
      slaTarget: status === 'new' ? 'first-reply' : status === 'open' ? 'next-reply' : null,
      slaDueAt: waiting ? minutesFromNow(dueIn) : null,
      slaBreached: waiting && dueIn < 0,
      replies: (index * 7) % 12,
      satisfaction:
        status === 'solved' || status === 'closed' ? (index % 9 === 0 ? 'bad' : 'good') : null,
    }
  })
}

/**
 * The SLA targets of ticket 48213 for its aside. A target has a due time and,
 * when an agent met it, a met time. The next reply was met 8 minutes late.
 */
export const ticketSla: {
  target: SlaTarget
  label: string
  dueAt: string
  metAt: string | null
}[] = [
  {
    target: 'first-reply',
    label: 'First reply',
    dueAt: minutesAgo(1_400),
    metAt: minutesAgo(1_452),
  },
  { target: 'next-reply', label: 'Next reply', dueAt: minutesAgo(20), metAt: minutesAgo(12) },
  // The resolution target of 24 hours ends 20 minutes ago too, and nobody met it.
  { target: 'resolution', label: 'Resolution', dueAt: minutesAgo(20), metAt: null },
]

/**
 * The values of ticket 48213 that only its record page shows: the type, the
 * Cc list and the custom fields of the desk.
 */
export const ticketDetail = {
  id: 48213,
  type: 'incident' as 'question' | 'incident' | 'problem' | 'task' | null,
  cc: ['devops-oncall@northwind-traders.example.com', 'Marcus Liebermann-Adeyemi'],
  customFields: [
    { label: 'Product area', value: 'Webhooks' },
    { label: 'Environment', value: 'Production' },
    { label: 'Affected stores', value: '300+' },
    { label: 'Jira issue', value: 'PLAT-4471' },
    { label: 'Root cause', value: null },
  ],
}

/**
 * Forty custom fields, as a desk has after some years, for the extreme state
 * of the ticket aside. Many are empty.
 */
export const manyCustomFields = Array.from({ length: 40 }, (_, index) => {
  const labels = [
    'Product area',
    'Environment',
    'Browser',
    'Operating system',
    'App version',
    'Region',
    'Contract tier',
    'Refund amount',
    'Order number',
    'Jira issue',
  ]
  const values = ['Webhooks', 'Production', null, 'macOS 26.1', '4.18.2', null, 'Premium', null]
  return {
    label: `${labels[index % labels.length] ?? 'Field'}${index >= labels.length ? ` ${Math.floor(index / labels.length) + 1}` : ''}`,
    value: values[index % values.length] ?? null,
  }
})

/**
 * The tickets in each status segment of a desk with 48,000 tickets, for the
 * extreme state. The fixture makes only some of these rows.
 */
export const extremeCounts: Record<Exclude<StatusCategory, 'spam'>, number> = {
  'open': 13_712,
  'pending': 6_858,
  'on-hold': 6_851,
  'solved': 20_579,
}

/* Conversation of one ticket */

export type TicketMessage = {
  id: string
  author: string
  authorKind: 'requester' | 'agent' | 'system'
  visibility: 'public' | 'internal'
  body: string
  /** The earlier email that a reply quotes below its own text. */
  quoted?: string
  attachments: { name: string; sizeBytes: number }[]
  at: string
}

export const ticketConversation: TicketMessage[] = [
  {
    id: 'msg_1',
    author: 'pe_2001',
    authorKind: 'requester',
    visibility: 'public',
    body: 'Hi team,\n\nSince your maintenance window on 26 Sep (02:00–04:00 UTC) we have received no webhooks on our production endpoint. Our staging endpoint still gets them. We did not change anything on our side. The dashboard shows the deliveries as "retrying" with a timeout.\n\nThis blocks our order sync for 300+ stores. Please treat it as P1.\n\nRachel',
    attachments: [
      { name: 'dashboard-deliveries-2026-09-27.png', sizeBytes: 412_880 },
      { name: 'nginx-access-log-excerpt.txt', sizeBytes: 18_204 },
    ],
    at: minutesAgo(1_460),
  },
  {
    id: 'msg_2',
    author: 'system',
    authorKind: 'system',
    visibility: 'internal',
    body: 'Priority set to Urgent by trigger "Enterprise + P1 keyword". Assigned to group Tier 2.',
    attachments: [],
    at: minutesAgo(1_460),
  },
  {
    id: 'msg_3',
    author: 'ag_01',
    authorKind: 'agent',
    visibility: 'public',
    body: 'Hi Rachel, thank you for the details. I see the timeouts to 203.0.113.42 on our side too. I have escalated this to our platform team and I will update you within the hour.',
    attachments: [],
    at: minutesAgo(1_452),
  },
  {
    id: 'msg_4',
    author: 'ag_01',
    authorKind: 'agent',
    visibility: 'internal',
    body: '@platform the maintenance moved egress to the new NAT range 198.51.100.0/24. Northwind allow-lists the old range. Can we confirm? If yes, we need to tell every enterprise customer with an allow-list, not only Northwind.',
    attachments: [],
    at: minutesAgo(1_440),
  },
  {
    id: 'msg_5',
    author: 'pe_2001',
    authorKind: 'requester',
    visibility: 'public',
    body: 'Any update? It is now 20 hours.',
    quoted:
      'On Sun, 27 Sep 2026 at 14:40, Priya Raghunathan <support@acme.example.com> wrote:\n> Hi Rachel, thank you for the details. I see the timeouts to 203.0.113.42 on our side too. I have escalated this to our platform team and I will update you within the hour.\n>\n> On Sun, 27 Sep 2026 at 14:32, Rachel Okonkwo wrote:\n>> Hi team,\n>> Since your maintenance window on 26 Sep (02:00–04:00 UTC) we have received no webhooks on our production endpoint.',
    attachments: [],
    at: minutesAgo(260),
  },
  {
    id: 'msg_6',
    author: 'system',
    authorKind: 'system',
    visibility: 'internal',
    body: 'SLA "Next reply" breached (target 1 hour).',
    attachments: [],
    at: minutesAgo(20),
  },
  {
    id: 'msg_6b',
    author: 'system',
    authorKind: 'system',
    visibility: 'internal',
    body: 'Priya Raghunathan changed the status from Open to Escalated.',
    attachments: [],
    at: minutesAgo(18),
  },
  {
    id: 'msg_7',
    author: 'ag_01',
    authorKind: 'agent',
    visibility: 'public',
    body: 'Rachel, we found the cause. Our outbound webhook traffic now comes from 198.51.100.0/24. Please add this range to your firewall allow-list. We will re-send all failed deliveries from the last 30 hours once you confirm. I am sorry for the late reply.',
    attachments: [{ name: 'egress-ip-ranges-2026-09.pdf', sizeBytes: 88_120 }],
    at: minutesAgo(12),
  },
]

/** A conversation of 200 messages, for the extreme state of the ticket screen. */
export function longConversation(count = 200): TicketMessage[] {
  return Array.from({ length: count }, (_, index) => {
    const fromAgent = index % 2 === 1
    return {
      id: `msg_long_${index}`,
      author: fromAgent ? 'ag_04' : 'pe_2004',
      authorKind: fromAgent ? 'agent' : 'requester',
      visibility: index % 11 === 0 && fromAgent ? 'internal' : 'public',
      body: fromAgent
        ? `Thank you. I have checked invoice ${index} and forwarded it to finance.`
        : `請求書の件、まだ解決していません。確認をお願いします。(${index})`,
      attachments:
        index % 15 === 0 ? [{ name: `invoice-${index}.pdf`, sizeBytes: 120_000 + index }] : [],
      at: minutesAgo((count - index) * 290),
    }
  })
}

/* Desk settings */

export type TimeRange = { start: string; end: string }

/**
 * Each day has zero or more time ranges, as in Freshdesk; a day with no range
 * is closed. The desk closes for lunch on weekdays and opens a short range on
 * Saturday.
 */
export const businessHours: {
  timezone: string
  schedule: { day: string; ranges: TimeRange[] }[]
  holidays: { name: string; date: string }[]
} = {
  timezone: 'Europe/Berlin',
  schedule: [
    {
      day: 'Monday',
      ranges: [
        { start: '08:00', end: '12:30' },
        { start: '13:30', end: '18:00' },
      ],
    },
    {
      day: 'Tuesday',
      ranges: [
        { start: '08:00', end: '12:30' },
        { start: '13:30', end: '18:00' },
      ],
    },
    {
      day: 'Wednesday',
      ranges: [
        { start: '08:00', end: '12:30' },
        { start: '13:30', end: '18:00' },
      ],
    },
    {
      day: 'Thursday',
      ranges: [
        { start: '08:00', end: '12:30' },
        { start: '13:30', end: '18:00' },
      ],
    },
    { day: 'Friday', ranges: [{ start: '08:00', end: '16:00' }] },
    { day: 'Saturday', ranges: [{ start: '10:00', end: '14:00' }] },
    { day: 'Sunday', ranges: [] },
  ],
  holidays: [
    { name: 'Tag der Deutschen Einheit', date: '2026-10-03' },
    { name: 'Christmas Eve (half day)', date: '2026-12-24' },
    { name: 'Christmas Day', date: '2026-12-25' },
  ],
}

/** A target in minutes, or null for no target. */
export type SlaTargets = {
  priority: TicketPriority
  firstReply: number | null
  nextReply: number | null
  resolution: number | null
}

/**
 * The SLA targets of the desk: a row for each priority and a column for each
 * target, as in Zendesk and Freshdesk. The targets count in business hours or
 * in calendar hours.
 */
export const slaPolicy: { hours: 'business' | 'calendar'; targets: SlaTargets[] } = {
  hours: 'business',
  targets: [
    { priority: 'urgent', firstReply: 60, nextReply: 120, resolution: 1_440 },
    { priority: 'high', firstReply: 240, nextReply: 480, resolution: 2_880 },
    { priority: 'normal', firstReply: 480, nextReply: 960, resolution: null },
    { priority: 'low', firstReply: 1_440, nextReply: null, resolution: null },
  ],
}

/* Overview */

export const deskTotals = {
  openTickets: 412,
  openTicketsPrior: 368,
  unassigned: 23,
  breachedSla: 9,
  medianFirstReplyMinutes: 47,
  medianFirstReplyPriorMinutes: 38,
  csat30d: 0.91,
  csat30dPrior: 0.93,
}

/** Tickets created and solved on each of the last 14 days, oldest first. */
export const ticketsByDay = Array.from({ length: 14 }, (_, index) => {
  const day = new Date(Date.parse(NOW) - (13 - index) * 86_400_000)
  const weekend = day.getUTCDay() === 0 || day.getUTCDay() === 6
  const created = weekend ? 18 + (index % 5) : 96 + ((index * 17) % 40)
  const solved = weekend ? 9 + (index % 4) : 88 + ((index * 23) % 36)
  return { day: day.toISOString().slice(0, 10), created, solved }
})
