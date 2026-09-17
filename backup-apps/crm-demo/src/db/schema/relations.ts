import { relations } from 'drizzle-orm'

import { areas } from './areas.ts'
import { tasks } from './tasks.ts'
import { agents } from './agents.ts'
import { contacts } from './contacts.ts'
import { viewings } from './viewings.ts'
import { activities } from './activities.ts'
import { tags, contactTags } from './tags.ts'
import { lostReasons } from './lost_reasons.ts'
import { leads, preferredLeadAreas } from './leads.ts'
import { deals, offers, dealParties } from './deals.ts'
import { properties, propertyMedia } from './properties.ts'

/*
 * All relations in one file. Tables reference one another across aggregates,
 * and only the `references` thunks survive an import cycle. Relations read
 * the table objects at module evaluation, so they wait until every table
 * module has loaded.
 */

export const agentsRelations = relations(agents, ({ many }) => ({
  ownedContacts: many(contacts),
  leads: many(leads),
  listings: many(properties),
  deals: many(deals),
  viewings: many(viewings),
  activities: many(activities),
  tasks: many(tasks),
}))

export const areasRelations = relations(areas, ({ many }) => ({
  properties: many(properties),
  preferredByLeads: many(preferredLeadAreas),
}))

export const tagsRelations = relations(tags, ({ many }) => ({
  contactTags: many(contactTags),
}))

export const contactTagsRelations = relations(contactTags, ({ one }) => ({
  contact: one(contacts, {
    fields: [contactTags.contactId],
    references: [contacts.id],
  }),
  tag: one(tags, { fields: [contactTags.tagId], references: [tags.id] }),
}))

export const lostReasonsRelations = relations(lostReasons, ({ many }) => ({
  deals: many(deals),
}))

export const contactsRelations = relations(contacts, ({ one, many }) => ({
  ownerAgent: one(agents, {
    fields: [contacts.ownerAgentId],
    references: [agents.id],
  }),
  contactTags: many(contactTags),
  leads: many(leads),
  ownedProperties: many(properties),
  deals: many(deals),
  dealParties: many(dealParties),
  viewings: many(viewings),
  activities: many(activities),
  tasks: many(tasks),
}))

export const leadsRelations = relations(leads, ({ one, many }) => ({
  contact: one(contacts, {
    fields: [leads.contactId],
    references: [contacts.id],
  }),
  assignedAgent: one(agents, {
    fields: [leads.assignedAgentId],
    references: [agents.id],
  }),
  property: one(properties, {
    fields: [leads.propertyId],
    references: [properties.id],
  }),
  convertedDeal: one(deals, {
    fields: [leads.convertedDealId],
    references: [deals.id],
  }),
  preferredAreas: many(preferredLeadAreas),
  activities: many(activities),
  tasks: many(tasks),
}))

export const preferredLeadAreasRelations = relations(preferredLeadAreas, ({ one }) => ({
  lead: one(leads, {
    fields: [preferredLeadAreas.leadId],
    references: [leads.id],
  }),
  area: one(areas, {
    fields: [preferredLeadAreas.areaId],
    references: [areas.id],
  }),
}))

export const propertiesRelations = relations(properties, ({ one, many }) => ({
  area: one(areas, { fields: [properties.areaId], references: [areas.id] }),
  ownerContact: one(contacts, {
    fields: [properties.ownerContactId],
    references: [contacts.id],
  }),
  listingAgent: one(agents, {
    fields: [properties.listingAgentId],
    references: [agents.id],
  }),
  media: many(propertyMedia),
  leads: many(leads),
  deals: many(deals),
  viewings: many(viewings),
  activities: many(activities),
  tasks: many(tasks),
}))

export const propertyMediaRelations = relations(propertyMedia, ({ one }) => ({
  property: one(properties, {
    fields: [propertyMedia.propertyId],
    references: [properties.id],
  }),
}))

export const dealsRelations = relations(deals, ({ one, many }) => ({
  property: one(properties, {
    fields: [deals.propertyId],
    references: [properties.id],
  }),
  contact: one(contacts, {
    fields: [deals.contactId],
    references: [contacts.id],
  }),
  agent: one(agents, { fields: [deals.agentId], references: [agents.id] }),
  lostReason: one(lostReasons, {
    fields: [deals.lostReasonId],
    references: [lostReasons.id],
  }),
  parties: many(dealParties),
  offers: many(offers),
  viewings: many(viewings),
  activities: many(activities),
  tasks: many(tasks),
}))

export const dealPartiesRelations = relations(dealParties, ({ one }) => ({
  deal: one(deals, { fields: [dealParties.dealId], references: [deals.id] }),
  contact: one(contacts, {
    fields: [dealParties.contactId],
    references: [contacts.id],
  }),
}))

export const offersRelations = relations(offers, ({ one }) => ({
  deal: one(deals, { fields: [offers.dealId], references: [deals.id] }),
}))

export const viewingsRelations = relations(viewings, ({ one }) => ({
  property: one(properties, {
    fields: [viewings.propertyId],
    references: [properties.id],
  }),
  contact: one(contacts, {
    fields: [viewings.contactId],
    references: [contacts.id],
  }),
  agent: one(agents, { fields: [viewings.agentId], references: [agents.id] }),
  deal: one(deals, { fields: [viewings.dealId], references: [deals.id] }),
}))

export const activitiesRelations = relations(activities, ({ one }) => ({
  contact: one(contacts, {
    fields: [activities.contactId],
    references: [contacts.id],
  }),
  lead: one(leads, { fields: [activities.leadId], references: [leads.id] }),
  property: one(properties, {
    fields: [activities.propertyId],
    references: [properties.id],
  }),
  deal: one(deals, { fields: [activities.dealId], references: [deals.id] }),
  agent: one(agents, { fields: [activities.agentId], references: [agents.id] }),
}))

export const tasksRelations = relations(tasks, ({ one }) => ({
  assignee: one(agents, {
    fields: [tasks.assigneeId],
    references: [agents.id],
  }),
  contact: one(contacts, {
    fields: [tasks.contactId],
    references: [contacts.id],
  }),
  lead: one(leads, { fields: [tasks.leadId], references: [leads.id] }),
  property: one(properties, {
    fields: [tasks.propertyId],
    references: [properties.id],
  }),
  deal: one(deals, { fields: [tasks.dealId], references: [deals.id] }),
}))
