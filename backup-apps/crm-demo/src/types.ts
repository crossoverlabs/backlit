import type { EnumOption } from '@backlit/contract'
import type { SorterState, PaginatorState } from '@backlit/sdk/types'

import type { db } from './db/client.ts'
import type {
  tags,
  areas,
  deals,
  leads,
  tasks,
  agents,
  offers,
  contacts,
  viewings,
  activities,
  properties,
  dealParties,
  lostReasons,
  propertyMedia,
  notifications,
} from './db/schema/main.ts'
import type {
  actorType,
  agentRole,
  dealStage,
  offerSide,
  leadIntent,
  leadSource,
  leadStatus,
  taskStatus,
  contactKind,
  subjectType,
  listingType,
  activityKind,
  propertyType,
  taskPriority,
  viewingStatus,
  propertyStatus,
  notificationKind,
} from './enums/main.ts'
import type { TagsRepository } from './repositories/tags_repository.ts'
import type { AreasRepository } from './repositories/areas_repository.ts'
import type { DealsRepository } from './repositories/deals_repository.ts'
import type { LeadsRepository } from './repositories/leads_repository.ts'
import type { TasksRepository } from './repositories/tasks_repository.ts'
import type { AgentsRepository } from './repositories/agents_repository.ts'
import type { ContactsRepository } from './repositories/contacts_repository.ts'
import type { ViewingsRepository } from './repositories/viewings_repository.ts'
import type { ActivitiesRepository } from './repositories/activities_repository.ts'
import type { PropertiesRepository } from './repositories/properties_repository.ts'
import type { LostReasonsRepository } from './repositories/lost_reasons_repository.ts'
import type { NotificationsRepository } from './repositories/notifications_repository.ts'

/** The database handle. Repositories accept it or a transaction inside it. */
export type Db = typeof db

/** A transaction opened on the database handle. */
export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0]

/**
 * What a repository `list` method receives. `Where` and `Columns` are per
 * repository. The sort is the Backlit sorter state, so a resolver passes
 * the parsed view state straight through.
 */
export type ListQuery<Where, Columns extends readonly string[]> = {
  where: Where
  sort: SorterState<Columns>
  page: number
  perPage: number
}

export type { PaginatorState }

/** What a repository `list` method returns. `total` counts every matching row. */
export type ListResult<Row> = {
  rows: Row[]
  total: number
}

/** One agent as stored. */
export type AgentRecord = typeof agents.$inferSelect

/** The values that create an agent. */
export type NewAgent = typeof agents.$inferInsert

/** The part of the signed-in agent the browser holds. */
export type SessionAgent = Pick<AgentRecord, 'id' | 'name' | 'email' | 'role'>

/** The conditions the agents list accepts. */
export type AgentsWhere = {
  active?: boolean
  role?: ExtractEnumValue<typeof agentRole>
  search?: string
}

/** The columns the agents list can sort by. */
export type AgentsSortColumns = readonly ['name', 'email', 'role', 'createdAt']

/**
 * One option of a domain enum. The value goes to Postgres and Zod, the
 * full option goes to Backlit.
 */
export type DomainEnumOption = EnumOption

/** The options tuple a domain enum accepts. It cannot be empty. */
export type DomainEnumOptions = readonly [DomainEnumOption, ...DomainEnumOption[]]

/** The values tuple of an options tuple, in the same order. */
export type ExtractEnumValues<Options extends DomainEnumOptions> = {
  [Index in keyof Options]: Options[Index] extends DomainEnumOption
    ? Options[Index]['value']
    : never
}

/**
 * A domain enum. One object gives the Postgres enum its name and values,
 * Zod its values, and Backlit its options.
 */
export type DomainEnum<Name extends string, Options extends DomainEnumOptions> = {
  /** The Postgres enum name. */
  name: Name
  /** The full options for `fields.enum`. */
  options: Options
  /** The values for `pgEnum` and `z.enum`. */
  values: ExtractEnumValues<Options>
  /** The label of one value. */
  label(value: Options[number]['value']): string
  /** True when the value is one of the enum values. */
  is(value: unknown): value is Options[number]['value']
}

/** The value union of a domain enum. */
export type ExtractEnumValue<Enum extends DomainEnum<string, DomainEnumOptions>> =
  Enum['options'][number]['value']

/** How expensive a locality is. It selects the price band. */
export type AreaTier = 'premium' | 'mid' | 'emerging'

/** One seeded agent. */
export type AgentFixture = {
  name: string
  email: string
  phone: string
  role: 'admin' | 'agent'
}

/** One seeded locality. */
export type AreaFixture = {
  name: string
  slug: string
  tier: AreaTier
  lat: number
  lng: number
  pinCode: string
}

/** One seeded society or project. A property inside it uses its name in the title. */
export type ProjectFixture = {
  areaSlug: string
  name: string
  propertyTypes: readonly ('apartment' | 'villa' | 'townhouse' | 'office' | 'retail')[]
}

/** A price range in rupees. Sale bands are the total price; rent bands are per month. */
export type PriceBand = {
  min: number
  max: number
}

/** A row of a lookup-backed set, as a picker shows it. */
export type Option = {
  id: string
  name: string
}

/** One locality as stored. */
export type AreaRecord = typeof areas.$inferSelect

/** The values that create a locality. */
export type NewArea = typeof areas.$inferInsert

/** The conditions the areas list accepts. */
export type AreasWhere = {
  search?: string
}

/** The columns the areas list can sort by. */
export type AreasSortColumns = readonly ['name', 'city']

/** One tag as stored. */
export type TagRecord = typeof tags.$inferSelect

/** The values that create a tag. */
export type NewTag = typeof tags.$inferInsert

/** The conditions the tags list accepts. */
export type TagsWhere = {
  search?: string
}

/** The columns the tags list can sort by. */
export type TagsSortColumns = readonly ['name']

/** One lost reason as stored. */
export type LostReasonRecord = typeof lostReasons.$inferSelect

/** The values that create a lost reason. */
export type NewLostReason = typeof lostReasons.$inferInsert

/** The conditions the lost reasons list accepts. */
export type LostReasonsWhere = {
  active?: boolean
}

/** The columns the lost reasons list can sort by. */
export type LostReasonsSortColumns = readonly ['label']

/** One contact as stored. */
export type ContactRecord = typeof contacts.$inferSelect

/** The values that create a contact. */
export type NewContact = typeof contacts.$inferInsert

/** A contact with the display data its list and detail need. */
export type ContactRow = ContactRecord & {
  /** The first and last name as one string. A company shows its company name. */
  fullName: string
  ownerAgent: Option | null
  tags: TagRecord[]
}

/** The conditions the contacts list accepts. */
export type ContactsWhere = {
  /** Matches the full name, the phone, and the email. */
  search?: string
  kind?: ExtractEnumValue<typeof contactKind>
  source?: ExtractEnumValue<typeof leadSource>
  ownerAgentId?: string
  /** Contacts that carry every one of these tags. */
  tagIds?: string[]
  /** Include archived contacts. Off by default. */
  archived?: boolean
}

/** The columns the contacts list can sort by. */
export type ContactsSortColumns = readonly ['fullName', 'phone', 'email', 'createdAt']

/** One lead as stored. */
export type LeadRecord = typeof leads.$inferSelect

/** The values that create a lead. */
export type NewLead = typeof leads.$inferInsert

/** A lead with the display data its list and detail need. */
export type LeadRow = LeadRecord & {
  contact: { id: string; name: string; phone: string }
  assignedAgent: Option | null
  /** The listing the inquiry came in on. */
  property: { id: string; reference: string; title: string } | null
  preferredAreas: Option[]
}

/**
 * The conditions the leads list accepts. The list filters use the plain
 * members. The matching service uses `bedroomsMax`, `budgetCovers`, and
 * `areaIds` to find the leads one property fits.
 */
export type LeadsWhere = {
  status?: ExtractEnumValue<typeof leadStatus>[]
  intent?: ExtractEnumValue<typeof leadIntent>[]
  source?: ExtractEnumValue<typeof leadSource>[]
  propertyType?: ExtractEnumValue<typeof propertyType>[]
  assignedAgentId?: string
  /** Leads with no agent. */
  unassigned?: boolean
  createdFrom?: Date
  createdTo?: Date
  /** Leads whose budget range overlaps this range. */
  budgetMin?: number
  budgetMax?: number
  /** Leads that need at most this many bedrooms, or state no count. */
  bedroomsMax?: number
  /** Leads whose budget range contains this price, with a tolerance. */
  budgetCovers?: { price: number; tolerance: number }
  /** Leads that prefer any of these areas. */
  areaIds?: string[]
  /** Matches the contact name and phone. */
  search?: string
  /** Include archived leads. Off by default. */
  archived?: boolean
}

/** The columns the leads list can sort by. */
export type LeadsSortColumns = readonly ['createdAt', 'status', 'intent', 'budgetMax', 'contact']

/** One property as stored. */
export type PropertyRecord = typeof properties.$inferSelect

/** The values that create a property. */
export type NewProperty = typeof properties.$inferInsert

/** One media row as stored. */
export type PropertyMediaRecord = typeof propertyMedia.$inferSelect

/** The values that add a media row. */
export type NewPropertyMedia = typeof propertyMedia.$inferInsert

/** A property with the display data its list needs. */
export type PropertyRow = PropertyRecord & {
  area: Option
  listingAgent: Option
  ownerContact: Option | null
  coverUrl: string | null
}

/** A property with everything its detail shows. */
export type PropertyDetail = PropertyRow & {
  media: PropertyMediaRecord[]
}

/**
 * The conditions the properties list accepts. The matching service uses
 * the same members to find the properties one lead fits.
 */
export type PropertiesWhere = {
  status?: ExtractEnumValue<typeof propertyStatus>[]
  propertyType?: ExtractEnumValue<typeof propertyType>[]
  listingType?: ExtractEnumValue<typeof listingType>
  priceMin?: number
  priceMax?: number
  bedroomsMin?: number
  areaIds?: string[]
  listingAgentId?: string
  ownerContactId?: string
  /** Matches the reference, the title, and the address. */
  search?: string
  /** Include archived properties. Off by default. */
  archived?: boolean
}

/** The columns the properties list can sort by. */
export type PropertiesSortColumns = readonly [
  'reference',
  'title',
  'price',
  'bedrooms',
  'builtAreaSqft',
  'status',
  'listedAt',
  'createdAt',
]

/** A contact as a related row shows it. */
export type ContactSummary = {
  id: string
  name: string
  phone: string
}

/** A property as a related row shows it. */
export type PropertySummary = {
  id: string
  reference: string
  title: string
  listingType: ExtractEnumValue<typeof listingType>
  price: number
}

/** One deal as stored. */
export type DealRecord = typeof deals.$inferSelect

/** The values that create a deal. */
export type NewDeal = typeof deals.$inferInsert

/** One deal party as stored. */
export type DealPartyRecord = typeof dealParties.$inferSelect

/** One offer as stored. */
export type OfferRecord = typeof offers.$inferSelect

/** The values that record an offer. */
export type NewOffer = typeof offers.$inferInsert

/** A deal with the display data its list needs. */
export type DealRow = DealRecord & {
  property: PropertySummary
  contact: ContactSummary
  agent: Option
  lostReason: Option | null
}

/** A party with its contact. */
export type DealPartyRow = DealPartyRecord & {
  contact: ContactSummary
}

/** A deal with everything its detail shows. */
export type DealDetail = DealRow & {
  parties: DealPartyRow[]
  offers: OfferRecord[]
}

/** The conditions the deals list accepts. */
export type DealsWhere = {
  stage?: ExtractEnumValue<typeof dealStage>[]
  agentId?: string
  propertyId?: string
  contactId?: string
  expectedCloseFrom?: Date
  expectedCloseTo?: Date
  closedFrom?: Date
  closedTo?: Date
  /** Matches the reference, the contact name, and the property title. */
  search?: string
}

/** The columns the deals list can sort by. */
export type DealsSortColumns = readonly [
  'reference',
  'stage',
  'agreedPrice',
  'expectedCloseOn',
  'stageChangedAt',
  'createdAt',
  'contact',
  'property',
]

/** The open deals of one stage and what they are worth. */
export type StageTotal = {
  stage: ExtractEnumValue<typeof dealStage>
  count: number
  /** The agreed price when one exists, else the listing price. */
  value: number
}

/** One viewing as stored. */
export type ViewingRecord = typeof viewings.$inferSelect

/** The values that schedule a viewing. */
export type NewViewing = typeof viewings.$inferInsert

/** A viewing with the display data its list needs. */
export type ViewingRow = ViewingRecord & {
  property: PropertySummary & { addressLine: string }
  contact: ContactSummary
  agent: Option
  deal: { id: string; reference: string } | null
}

/** The conditions the viewings list accepts. */
export type ViewingsWhere = {
  status?: ExtractEnumValue<typeof viewingStatus>[]
  agentId?: string
  propertyId?: string
  contactId?: string
  dealId?: string
  /** Viewings scheduled at or after this time. */
  from?: Date
  /** Viewings scheduled before this time. */
  to?: Date
  /** Matches the property title, the reference, and the contact name. */
  search?: string
}

/** The columns the viewings list can sort by. */
export type ViewingsSortColumns = readonly ['scheduledAt', 'status', 'property', 'contact']

/** One activity as stored. */
export type ActivityRecord = typeof activities.$inferSelect

/** The values that log an activity. */
export type NewActivity = typeof activities.$inferInsert

/** An activity with its agent. */
export type ActivityRow = ActivityRecord & {
  agent: Option
}

/** The record an activity or a task is about. */
export type Subject =
  { contactId: string } | { leadId: string } | { propertyId: string } | { dealId: string }

/** The conditions the activities list accepts. */
export type ActivitiesWhere = {
  subject?: Subject
  kind?: ExtractEnumValue<typeof activityKind>[]
  agentId?: string
  from?: Date
  to?: Date
}

/** The columns the activities list can sort by. */
export type ActivitiesSortColumns = readonly ['occurredAt']

/** One task as stored. */
export type TaskRecord = typeof tasks.$inferSelect

/** The values that create a task. */
export type NewTask = typeof tasks.$inferInsert

/** What a task points at, with a label to show. */
export type TaskSubject = {
  kind: 'contact' | 'lead' | 'property' | 'deal'
  id: string
  label: string
}

/** A task with the display data its list needs. */
export type TaskRow = TaskRecord & {
  assignee: Option
  subject: TaskSubject | null
}

/** The conditions the tasks list accepts. */
export type TasksWhere = {
  status?: ExtractEnumValue<typeof taskStatus>[]
  priority?: ExtractEnumValue<typeof taskPriority>[]
  assigneeId?: string
  subject?: Subject
  /** Tasks due at or after this time. */
  dueFrom?: Date
  /** Tasks due before this time. */
  dueTo?: Date
  /** Open tasks whose due time has passed. */
  overdue?: boolean
  /** Matches the title. */
  search?: string
}

/** The columns the tasks list can sort by. */
export type TasksSortColumns = readonly ['dueAt', 'priority', 'status', 'title', 'createdAt']

/** Every repository, as the container builds them on the pool. */
export type Repositories = {
  agents: AgentsRepository
  areas: AreasRepository
  tags: TagsRepository
  lostReasons: LostReasonsRepository
  contacts: ContactsRepository
  leads: LeadsRepository
  properties: PropertiesRepository
  deals: DealsRepository
  viewings: ViewingsRepository
  activities: ActivitiesRepository
  tasks: TasksRepository
  notifications: NotificationsRepository
}

/** One notification as stored. */
export type NotificationRecord = typeof notifications.$inferSelect

/** The values that create a notification. */
export type NewNotification = typeof notifications.$inferInsert

/** Who did the thing a notification is about, resolved from its type and id. */
export type NotificationActor =
  | { kind: 'agent' | 'contact'; id: string; name: string }
  | { kind: 'system'; id: null; name: 'System' }

/** What a notification is about, resolved from its type and id. */
export type NotificationSubject = {
  kind: ExtractEnumValue<typeof subjectType>
  id: string
  label: string
}

/** A notification with its actor and its subject resolved. */
export type NotificationRow = NotificationRecord & {
  kind: ExtractEnumValue<typeof notificationKind>
  actorType: ExtractEnumValue<typeof actorType>
  actor: NotificationActor
  subject: NotificationSubject
}

/** The conditions the notifications list accepts. */
export type NotificationsWhere = {
  recipientAgentId: string
  unread?: boolean
}

/** The columns the notifications list can sort by. */
export type NotificationsSortColumns = readonly ['createdAt']

/** What a viewing needs to be scheduled. */
export type ScheduleViewingInput = {
  propertyId: string
  contactId: string
  agentId: string
  scheduledAt: Date
  durationMinutes?: number
  /** The deal the viewing belongs to. Absent, the open deal of the contact on the property is used. */
  dealId?: string
}

/** What an offer or counter offer records. */
export type OfferInput = {
  side: ExtractEnumValue<typeof offerSide>
  amount: number
  conditions?: string
  expiresAt?: Date
}

/** What closing a deal as won needs. */
export type CloseWonInput = {
  /** Absent, the accepted offer's amount. */
  agreedPrice?: number
  closedOn: Date
  /** For a sale. Absent, the deal's rate, else 1 percent. */
  commissionRate?: number
}

/** What closing a deal as lost needs. */
export type CloseLostInput = {
  lostReasonId: string
  note?: string
}

/** One entry of a subject's timeline, merged from several tables. */
export type TimelineItem = {
  kind: 'activity' | 'viewing' | 'offer' | 'task'
  id: string
  at: Date
  title: string
  body: string | null
  agent: Option | null
  /** The status-like value of the source row, for a badge. */
  status: string | null
}

/** The numbers the dashboard shows. */
export type DashboardSummary = {
  activeListings: number
  underOffer: number
  newLeadsLast7Days: number
  viewingsToday: number
  overdueTasks: number
  pipeline: StageTotal[]
  wonThisMonth: { count: number; commission: number }
  leadSourcesLast30Days: { source: ExtractEnumValue<typeof leadSource>; count: number }[]
}
