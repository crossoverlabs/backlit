# Plan

The [north star](./north-star.md) sets the goal. The [gap log](./gap-log.md) records
the Backlit affordances the demo needs. This document records the scope, the data
model, the data access layer, and the interface.

## Scope

| Module     | What it must do                                                                                                                           |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Dashboard  | KPIs, pipeline value by stage, lead sources, viewings today, my open tasks, recent activity.                                              |
| Leads      | Inbound inquiries. Capture, assign, qualify, disqualify, convert to a deal. Requirements: intent, budget, property type, bedrooms, areas. |
| Contacts   | Persons and companies. Roles come from deals: buyer, seller, tenant, landlord. Tags, owner agent, timeline, merge duplicates.             |
| Properties | The inventory. Address and geo, type, sale or rent, status lifecycle, price, facts, amenities, photos, documents, owner, listing agent.   |
| Deals      | One contact pursuing one property through a stage pipeline. Offers with counter history. Parties. Commission. Won or lost with reason.    |
| Viewings   | Appointments between agent, contact, and property. Schedule, complete with feedback, cancel, no-show, reschedule.                         |
| Tasks      | Follow-ups with due date, priority, assignee, and a linked record.                                                                        |
| Activities | The timeline: call, email, note, meeting, stage change, system event. Attached to a contact, lead, property, or deal.                     |
| Reports    | Funnel, source performance, days on market, agent leaderboard. Second pass.                                                               |
| Settings   | Agents, areas, tags, lost reasons. Plain CRUD with delete.                                                                                |

Out of scope: multi-agency tenancy, email and WhatsApp integration, portal syndication,
e-signature, invoicing, authentication.

## Enums

Each enum is one value object in `src/enums/`. The Drizzle schema, the Zod schemas,
and the Backlit resources import the same object.

```ts
export const leadStatus = defineEnum('lead_status', [
  { value: 'new', label: 'New', tone: 'info' },
  { value: 'contacted', label: 'Contacted', tone: 'info' },
  { value: 'qualified', label: 'Qualified', tone: 'success' },
  { value: 'unqualified', label: 'Unqualified', tone: 'neutral' },
  { value: 'converted', label: 'Converted', tone: 'success' },
])
```

`defineEnum` returns:

- `name`: the Postgres enum name.
- `values`: the literal tuple. Drizzle uses it in `pgEnum`. Zod uses it in `z.enum`.
- `options`: the `{ value, label, tone }` tuple. Backlit uses it in `fields.enum`.
- `label(value)` and `is(value)` for services and seed code.
- `Value`: the union type.

`defineEnum` is demo code in `src/enums/define_enum.ts`. It moves to the SDK with an
ADR only when a second demo needs it.

| Enum            | Values                                                                                                   |
| --------------- | -------------------------------------------------------------------------------------------------------- |
| agent_role      | admin, agent                                                                                             |
| contact_kind    | person, company                                                                                          |
| lead_source     | website, portal, referral, walk_in, phone, social, sign_board                                            |
| lead_intent     | buy, rent, sell, let                                                                                     |
| lead_status     | new, contacted, qualified, unqualified, converted                                                        |
| property_type   | apartment, builder_floor, house, villa, townhouse, plot, office, retail, warehouse                       |
| listing_type    | sale, rent                                                                                               |
| property_status | draft, active, under_offer, sold, let, withdrawn                                                         |
| furnishing      | unfurnished, semi_furnished, furnished                                                                   |
| amenity         | parking, pool, gym, garden, balcony, elevator, security, storage, pet_friendly, power_backup, club_house |
| media_kind      | photo, floor_plan, document                                                                              |
| deal_stage      | inquiry, viewing, offer, negotiation, agreement, closed_won, closed_lost                                 |
| party_role      | buyer, seller, tenant, landlord, lawyer, co_agent                                                        |
| offer_status    | submitted, countered, accepted, rejected, withdrawn, expired                                             |
| offer_side      | buyer, seller                                                                                            |
| viewing_status  | scheduled, completed, cancelled, no_show                                                                 |
| interest_level  | low, medium, high                                                                                        |
| activity_kind   | call, email, note, meeting, stage_change, system                                                         |
| task_priority   | low, normal, high                                                                                        |
| task_status     | open, done                                                                                               |

Lookup-backed sets stay tables: agents, areas, tags, lost reasons.

## PostgreSQL

Conventions:

- UUID primary keys.
- `timestamptz` for all times. `date` for calendar days.
- Money as `numeric(14,2)` plus `char(3)` currency. The seed uses INR.
- `citext` for email.
- Every table has `created_at`, `updated_at`, and `created_by`.
- Contacts, leads, and properties use `archived_at` for soft archive. Other tables hard
  delete.
- `pg_trgm` indexes on search columns.
- Activities and tasks link to a subject through four nullable foreign keys and a check
  constraint. Activities require exactly one subject. Tasks permit at most one.
- Many-to-many relations use pivot tables with foreign keys.

| Table                | Columns                                                                                                                                                                                                                                                                                                                                                                | Indexes                                                                                                          |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| agents               | id, name, email, phone, role, active, timestamps                                                                                                                                                                                                                                                                                                                       | email unique                                                                                                     |
| areas                | id, city, name, slug, lat, lng                                                                                                                                                                                                                                                                                                                                         | slug unique                                                                                                      |
| tags                 | id, name, tone                                                                                                                                                                                                                                                                                                                                                         | name unique                                                                                                      |
| lost_reasons         | id, label, active                                                                                                                                                                                                                                                                                                                                                      |                                                                                                                  |
| contacts             | id, kind, first_name, last_name, company_name, email, phone, secondary_phone, source, owner_agent_id, address_line, city, pin_code, notes, archived_at, timestamps                                                                                                                                                                                                     | trgm on full name, phone, email; owner_agent_id                                                                  |
| contact_tags         | contact_id, tag_id                                                                                                                                                                                                                                                                                                                                                     | composite PK                                                                                                     |
| leads                | id, contact_id, intent, status, source, assigned_agent_id, property_type, bedrooms_min, budget_min, budget_max, currency, message, property_id, unqualified_reason, converted_deal_id, archived_at, timestamps                                                                                                                                                         | status, assigned_agent_id, created_at                                                                            |
| preferred_lead_areas | lead_id, area_id                                                                                                                                                                                                                                                                                                                                                       | composite PK                                                                                                     |
| properties           | id, reference, title, description, property_type, listing_type, status, price, currency, address_line, area_id, city, pin_code, lat, lng, bedrooms, bathrooms, built_area_sqft, plot_area_sqyd, floor, total_floors, year_built, furnishing, parking_spaces, amenities (amenity[]), owner_contact_id, listing_agent_id, listed_at, expires_at, archived_at, timestamps | reference unique; status, listing_type, area_id, price, listing_agent_id; trgm on title, address_line, reference |
| property_media       | id, property_id, kind, url, caption, position, is_cover, created_by, created_at                                                                                                                                                                                                                                                                                        | property_id, position                                                                                            |
| deals                | id, reference, property_id, contact_id, agent_id, stage, agreed_price, currency, commission_rate, commission_amount, expected_close_on, closed_on, lost_reason_id, lost_note, stage_changed_at, timestamps                                                                                                                                                             | reference unique; partial unique (property_id, contact_id) where stage is not closed_lost; stage, agent_id       |
| deal_parties         | id, deal_id, contact_id, role                                                                                                                                                                                                                                                                                                                                          | unique (deal_id, contact_id, role)                                                                               |
| offers               | id, deal_id, side, amount, currency, status, submitted_at, expires_at, conditions, responded_at, timestamps                                                                                                                                                                                                                                                            | deal_id                                                                                                          |
| viewings             | id, property_id, contact_id, agent_id, deal_id, scheduled_at, duration_minutes, status, interest_level, feedback, cancel_reason, timestamps                                                                                                                                                                                                                            | (agent_id, scheduled_at), property_id, contact_id                                                                |
| activities           | id, kind, contact_id, lead_id, property_id, deal_id, agent_id, occurred_at, summary, body, outcome, created_at                                                                                                                                                                                                                                                         | each subject with occurred_at desc; check exactly one subject                                                    |
| tasks                | id, title, description, due_at, priority, status, assignee_id, contact_id, lead_id, property_id, deal_id, completed_at, timestamps                                                                                                                                                                                                                                     | (assignee_id, status, due_at); check at most one subject                                                         |

## Drizzle

- One file per aggregate under `src/db/schema/`. `enums.ts` builds each `pgEnum` from
  the enum value objects. `main.ts` is the barrel.
- `relations()` in each file.
- A shared `timestamps` column set.
- `numeric` with `mode: 'number'`.
- `citext` through `customType`.
- Migrations by drizzle-kit in `drizzle/`.
- Seed by seeded faker with an Indian locale. Volumes: 8 agents, 25 areas, 2,000
  contacts, 600 properties, 1,200 leads, 400 deals, 900 viewings, 8,000 activities,
  500 tasks.

The property table fixes the conventions:

```ts
export const properties = pgTable(
  'properties',
  {
    id: uuid().primaryKey().defaultRandom(),
    reference: text().notNull().unique(),
    title: text().notNull(),
    description: text(),
    propertyType: propertyTypeEnum().notNull(),
    listingType: listingTypeEnum().notNull(),
    status: propertyStatusEnum().notNull().default('draft'),
    price: numeric({ precision: 14, scale: 2, mode: 'number' }).notNull(),
    currency: char({ length: 3 }).notNull().default('INR'),
    addressLine: text().notNull(),
    areaId: uuid()
      .references(() => areas.id)
      .notNull(),
    pinCode: char({ length: 6 }),
    lat: doublePrecision(),
    lng: doublePrecision(),
    bedrooms: integer(),
    bathrooms: integer(),
    builtAreaSqft: integer(),
    plotAreaSqyd: integer(),
    amenities: amenityEnum().array().notNull().default([]),
    ownerContactId: uuid().references(() => contacts.id),
    listingAgentId: uuid()
      .references(() => agents.id)
      .notNull(),
    listedAt: timestamp({ withTimezone: true }),
    archivedAt: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index('properties_status_idx').on(t.status),
    index('properties_area_idx').on(t.areaId),
    index('properties_price_idx').on(t.price),
  ]
)
```

## Repositories

Only repositories import Drizzle. A Backlit resolver gets repositories and services from
`src/container.ts`. It does not write queries.

- Each repository owns one aggregate and its child tables.
- Each method accepts a `Db | Tx`, so a service can run several repositories in one
  transaction.
- Every `list` method takes `{ where, sort, page, perPage }` and returns
  `{ rows, total }`. The sort type equals the Backlit sorter output. The repository
  maps column names to SQL.
- List rows embed the display refs the tables need, for example agent `{ id, name }`
  and area `{ id, name }`.

| Repository            | Tables                                 |
| --------------------- | -------------------------------------- |
| AgentsRepository      | agents                                 |
| AreasRepository       | areas                                  |
| TagsRepository        | tags, contact_tags                     |
| LostReasonsRepository | lost_reasons                           |
| ContactsRepository    | contacts, search by name, phone, email |
| LeadsRepository       | leads, preferred_lead_areas            |
| PropertiesRepository  | properties, property_media             |
| DealsRepository       | deals, deal_parties, offers            |
| ViewingsRepository    | viewings                               |
| ActivitiesRepository  | activities                             |
| TasksRepository       | tasks                                  |

## Services

A service owns a rule that crosses repositories. Every mutation writes an activity in
the same transaction.

| Service          | Operations and rules                                                                                                                                                                                                                                                                                                                                                   |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| LeadService      | assign, qualify, disqualify, convert. Convert creates the deal at inquiry, adds the buyer or tenant party, marks the lead converted, logs the activity.                                                                                                                                                                                                                |
| DealService      | moveStage: agreement needs an accepted offer, closed_won needs an agreed price, closed_lost needs a reason. recordOffer, respondToOffer: an accepted offer rejects the other open offers, moves the deal to agreement, sets the property under_offer. closeWon: property sold or let, commission computed, other open deals on the property closed as lost. closeLost. |
| ViewingService   | schedule with an agent conflict check, complete with feedback, cancel, noShow, reschedule. A completed viewing moves a linked deal from inquiry to viewing.                                                                                                                                                                                                            |
| PropertyService  | publish with validation: price, address, area, at least one photo. withdraw. changePrice logs old and new price.                                                                                                                                                                                                                                                       |
| ContactService   | merge reassigns leads, deals, viewings, activities, and tasks, then archives the duplicate. Second pass.                                                                                                                                                                                                                                                               |
| MatchingService  | propertiesForLead, leadsForProperty: intent to listing type, budget with 10 percent tolerance, type, bedrooms, area overlap, active status.                                                                                                                                                                                                                            |
| TimelineService  | One ordered feed for a subject from activities, viewings, offers, and tasks.                                                                                                                                                                                                                                                                                           |
| DashboardService | Counts, pipeline value by stage, lead sources for the last 30 days, viewings today, my open tasks.                                                                                                                                                                                                                                                                     |
| ReportsService   | Funnel, source performance, days on market, agent leaderboard. Second pass.                                                                                                                                                                                                                                                                                            |

## Interface

Shell: sidebar with Dashboard, Leads, Contacts, Properties, Deals, Viewings, Tasks,
Reports, and a Settings group. Agent switcher in the header.

| Screen     | Interactions                                                                                                                                                                                                                                                                                                                                                                                                    |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dashboard  | Six stat widgets. Pipeline by stage and lead sources as charts. Viewings today and my tasks as tables with row actions. Recent activity feed.                                                                                                                                                                                                                                                                   |
| Leads      | List filtered by status, source, intent, agent, created period, budget range, area. Row actions: assign, qualify, disqualify with reason, convert with a property picker, log call. Detail: requirements, matching properties zone, timeline, tasks. Forms with conditional fields: budget for buy and rent, owned property for sell and let. Contact picker with create-in-drawer. Areas as a many-ref picker. |
| Contacts   | One search across name, phone, email. Filters by tag, owner, kind. Detail with header, click-to-call, mailto, and tabs: overview, deals, viewings, activity, tasks. Action bar: add note, log call, schedule viewing, new task, merge.                                                                                                                                                                          |
| Properties | Table and card grid with cover photo. Filters by status, type, listing type, price range, bedrooms, area, agent. Detail: gallery, key facts, description, owner, agent, matching leads zone, viewings, offers, deals, activity. Actions: publish, withdraw, change price, schedule viewing, upload photos, reorder photos. Create form in sections: address with map pin, details, pricing, amenities, media.   |
| Deals      | Kanban by stage and a list. Detail: stage stepper, parties, offers table with accept, counter, reject, withdraw dialogs, commission, activity, documents. Actions: move stage, record offer, close won with agreed price and date, close lost with reason.                                                                                                                                                      |
| Viewings   | Week calendar and agenda table. Filters by agent, date range, status. Actions: complete with interest level and feedback, cancel with reason, reschedule, no-show.                                                                                                                                                                                                                                              |
| Tasks      | My tasks grouped as overdue, today, upcoming. Inline done toggle, snooze, reassign.                                                                                                                                                                                                                                                                                                                             |
| Reports    | Funnel, sources, days on market, leaderboard as charts and tables, with export. Second pass.                                                                                                                                                                                                                                                                                                                    |
| Settings   | Four plain CRUD resources with delete and confirmation.                                                                                                                                                                                                                                                                                                                                                         |

## Layout

```
apps/crm-demo/
  docs/
  drizzle/
  src/
    enums/
    db/schema/
    db/seed/
    repositories/
    services/
    resources/
    client/
    container.ts
    app.ts
    server.ts
  tests/journeys/
```

The host files are copied from the ecom demo. The journey tests in `tests/journeys/`
run the five journeys of the north star against the seeded database.
