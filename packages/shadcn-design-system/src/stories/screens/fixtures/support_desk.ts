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

export type Agent = {
  id: string
  name: string
  email: string
  role: 'admin' | 'agent' | 'light-agent'
  groups: string[]
  avatarUrl: string | null
  online: boolean
  openTickets: number
}

export const agents: Agent[] = [
  {
    id: 'ag_01',
    name: 'Priya Raghunathan',
    email: 'priya@acme-support.example.com',
    role: 'admin',
    groups: ['Tier 2', 'Billing'],
    avatarUrl: null,
    online: true,
    openTickets: 14,
  },
  {
    id: 'ag_02',
    name: 'Tomás Echeverría',
    email: 'tomas@acme-support.example.com',
    role: 'agent',
    groups: ['Tier 1'],
    avatarUrl: null,
    online: true,
    openTickets: 31,
  },
  {
    id: 'ag_03',
    name: 'Mei-Ling Oyelaran-Whitfield',
    email: 'meiling.oyelaran-whitfield@acme-support.example.com',
    role: 'agent',
    groups: ['Tier 1', 'Tier 2', 'Enterprise', 'Integrations'],
    avatarUrl: null,
    online: false,
    openTickets: 0,
  },
  {
    id: 'ag_04',
    name: 'Jonas Berg',
    email: 'jonas@acme-support.example.com',
    role: 'agent',
    groups: ['Billing'],
    avatarUrl: null,
    online: false,
    openTickets: 9,
  },
  {
    id: 'ag_05',
    name: 'Aditi',
    email: 'aditi@acme-support.example.com',
    role: 'light-agent',
    groups: [],
    avatarUrl: null,
    online: true,
    openTickets: 0,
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
    tickets: 112,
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
    tickets: 1,
    lastSeenAt: minutesAgo(3),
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

export type TicketPriority = 'urgent' | 'high' | 'normal' | 'low'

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
    slaDueAt: null,
    slaBreached: false,
    replies: 1,
    satisfaction: null,
  },
]

/**
 * A long list of tickets for the extreme state of a table: 1,000 tickets
 * made from a fixed sequence, so every run gives the same rows.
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
      createdAt: minutesAgo(index * 37 + 60),
      updatedAt: minutesAgo(index * 37),
      firstResponseAt: status === 'new' ? null : minutesAgo(index * 37 + 30),
      slaDueAt:
        status === 'open' || status === 'new' ? minutesFromNow(((index * 13) % 240) - 60) : null,
      slaBreached: index % 17 === 0,
      replies: (index * 7) % 12,
      satisfaction:
        status === 'solved' || status === 'closed' ? (index % 9 === 0 ? 'bad' : 'good') : null,
    }
  })
}

/* Conversation of one ticket */

export type TicketMessage = {
  id: string
  author: string
  authorKind: 'requester' | 'agent' | 'system'
  visibility: 'public' | 'internal'
  body: string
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

export const businessHours = {
  timezone: 'Europe/Berlin',
  schedule: [
    { day: 'Monday', open: '08:00', close: '18:00' },
    { day: 'Tuesday', open: '08:00', close: '18:00' },
    { day: 'Wednesday', open: '08:00', close: '18:00' },
    { day: 'Thursday', open: '08:00', close: '18:00' },
    { day: 'Friday', open: '08:00', close: '16:00' },
    { day: 'Saturday', open: null, close: null },
    { day: 'Sunday', open: null, close: null },
  ],
  holidays: [
    { name: 'Tag der Deutschen Einheit', date: '2026-10-03' },
    { name: 'Christmas Eve (half day)', date: '2026-12-24' },
    { name: 'Christmas Day', date: '2026-12-25' },
  ],
}

export type SlaRule = {
  name: string
  conditions: string
  firstReply: string
  nextReply: string | null
  resolution: string | null
  hours: 'business' | 'calendar'
  active: boolean
}

export const slaRules: SlaRule[] = [
  {
    name: 'Enterprise 24/7',
    conditions: 'Company plan is Enterprise',
    firstReply: '1 hour',
    nextReply: '2 hours',
    resolution: '24 hours',
    hours: 'calendar',
    active: true,
  },
  {
    name: 'Urgent priority from any paid plan, except tickets that came in through the public API',
    conditions: 'Priority is Urgent, and plan is not Free, and channel is not API',
    firstReply: '2 hours',
    nextReply: '4 hours',
    resolution: null,
    hours: 'business',
    active: true,
  },
  {
    name: 'Default',
    conditions: 'All other tickets',
    firstReply: '8 hours',
    nextReply: null,
    resolution: null,
    hours: 'business',
    active: true,
  },
  {
    name: 'Holiday season 2025 (old)',
    conditions: 'Created between 20 Dec and 2 Jan',
    firstReply: '24 hours',
    nextReply: null,
    resolution: null,
    hours: 'calendar',
    active: false,
  },
]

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
