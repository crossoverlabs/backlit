import {
  E_NOT_FOUND,
  E_OPEN_DEAL_EXISTS,
  E_PROPERTY_NOT_AVAILABLE,
  E_LEAD_ALREADY_CONVERTED,
} from '../errors.ts'
import { leadSource } from '../enums/main.ts'
import type { Db, NewLead, DealRecord, LeadRecord, Repositories } from '../types.ts'

/** Moves a lead through its statuses and turns it into a deal. */
export class LeadService {
  #db: Db
  #repositories: Repositories

  constructor(db: Db, repositories: Repositories) {
    this.#db = db
    this.#repositories = repositories
  }

  /** Records a new inquiry. It starts as new, or contacted when an agent already has it. */
  async create(
    actorId: string,
    values: Omit<NewLead, 'status' | 'createdBy'>,
    areaIds: string[]
  ): Promise<LeadRecord> {
    return this.#db.transaction(async (tx) => {
      const lead = await this.#repositories.leads.using(tx).create(
        {
          ...values,
          status: values.assignedAgentId ? 'contacted' : 'new',
          createdBy: actorId,
        },
        areaIds
      )
      await this.#repositories.activities.using(tx).create({
        kind: 'system',
        leadId: lead.id,
        agentId: actorId,
        summary: `Lead created from ${leadSource.label(lead.source).toLowerCase()}`,
      })
      return lead
    })
  }

  /** Changes the requirement. The status does not change. */
  async update(
    actorId: string,
    leadId: string,
    values: Partial<Omit<NewLead, 'status' | 'createdBy'>>,
    areaIds: string[]
  ): Promise<LeadRecord> {
    return this.#db.transaction(async (tx) => {
      await this.#leadOrFail(leadId)
      const updated = await this.#repositories.leads.using(tx).update(leadId, values, areaIds)
      await this.#repositories.activities.using(tx).create({
        kind: 'system',
        leadId,
        agentId: actorId,
        summary: 'Requirement updated',
      })
      return updated!
    })
  }

  /** Gives the lead to an agent. */
  async assign(actorId: string, leadId: string, agentId: string): Promise<LeadRecord> {
    return this.#db.transaction(async (tx) => {
      const leads = this.#repositories.leads.using(tx)
      const lead = await this.#leadOrFail(leadId)
      const agent = await this.#repositories.agents.find(agentId)
      if (agent === null) throw new E_NOT_FOUND(['agent', agentId])

      const updated = await leads.update(leadId, {
        assignedAgentId: agentId,
        status: lead.status === 'new' ? 'contacted' : lead.status,
      })
      await this.#repositories.activities.using(tx).create({
        kind: 'system',
        leadId,
        agentId: actorId,
        summary: `Assigned to ${agent.name}`,
      })
      return updated!
    })
  }

  /** Records a call with the lead. A new lead becomes contacted. */
  async logCall(
    actorId: string,
    leadId: string,
    summary: string,
    outcome?: string
  ): Promise<LeadRecord> {
    return this.#db.transaction(async (tx) => {
      const lead = await this.#leadOrFail(leadId)
      await this.#repositories.activities.using(tx).create({
        kind: 'call',
        leadId,
        agentId: actorId,
        summary,
        outcome: outcome ?? null,
      })
      if (lead.status !== 'new') return lead
      return (await this.#repositories.leads.using(tx).update(leadId, { status: 'contacted' }))!
    })
  }

  /** Marks the lead as a real requirement. */
  async qualify(actorId: string, leadId: string): Promise<LeadRecord> {
    return this.#setStatus(actorId, leadId, 'qualified', 'Qualified')
  }

  /** Closes the lead without a deal. */
  async disqualify(actorId: string, leadId: string, reason: string): Promise<LeadRecord> {
    return this.#db.transaction(async (tx) => {
      await this.#leadOrFail(leadId)
      const updated = await this.#repositories.leads
        .using(tx)
        .update(leadId, { status: 'unqualified', unqualifiedReason: reason })
      await this.#repositories.activities.using(tx).create({
        kind: 'system',
        leadId,
        agentId: actorId,
        summary: `Marked unqualified: ${reason}`,
      })
      return updated!
    })
  }

  /**
   * Turns the lead into a deal on one property. The deal starts at inquiry
   * with the lead's contact as buyer or tenant and the owner as seller or
   * landlord.
   */
  async convert(actorId: string, leadId: string, propertyId: string): Promise<DealRecord> {
    return this.#db.transaction(async (tx) => {
      const leads = this.#repositories.leads.using(tx)
      const deals = this.#repositories.deals.using(tx)
      const activities = this.#repositories.activities.using(tx)

      const lead = await this.#leadOrFail(leadId)
      if (lead.convertedDealId !== null) {
        const existing = await deals.find(lead.convertedDealId)
        throw new E_LEAD_ALREADY_CONVERTED([existing?.reference ?? lead.convertedDealId])
      }

      const property = await this.#repositories.properties.find(propertyId)
      if (property === null) throw new E_NOT_FOUND(['property', propertyId])
      if (property.status !== 'active') throw new E_PROPERTY_NOT_AVAILABLE([property.status])

      const open = await deals.findOpen(propertyId, lead.contactId)
      if (open !== null) throw new E_OPEN_DEAL_EXISTS([open.reference])

      const agentId = lead.assignedAgentId ?? actorId
      const sale = property.listingType === 'sale'
      const deal = await deals.create({
        reference: await deals.nextReference(),
        propertyId,
        contactId: lead.contactId,
        agentId,
        stage: 'inquiry',
        currency: property.currency,
        commissionRate: sale ? 1 : null,
        createdBy: actorId,
      })

      await deals.addParty({
        dealId: deal.id,
        contactId: lead.contactId,
        role: sale ? 'buyer' : 'tenant',
      })
      if (property.ownerContactId !== null) {
        await deals.addParty({
          dealId: deal.id,
          contactId: property.ownerContactId,
          role: sale ? 'seller' : 'landlord',
        })
      }

      await leads.update(leadId, {
        status: 'converted',
        convertedDealId: deal.id,
        assignedAgentId: agentId,
      })
      await activities.create({
        kind: 'system',
        leadId,
        agentId: actorId,
        summary: `Converted to deal ${deal.reference} on ${property.reference}`,
      })
      await activities.create({
        kind: 'system',
        dealId: deal.id,
        agentId: actorId,
        summary: `Deal created from a ${lead.intent} lead`,
      })
      return deal
    })
  }

  async #setStatus(
    actorId: string,
    leadId: string,
    status: LeadRecord['status'],
    summary: string
  ): Promise<LeadRecord> {
    return this.#db.transaction(async (tx) => {
      await this.#leadOrFail(leadId)
      const updated = await this.#repositories.leads.using(tx).update(leadId, { status })
      await this.#repositories.activities
        .using(tx)
        .create({ kind: 'system', leadId, agentId: actorId, summary })
      return updated!
    })
  }

  async #leadOrFail(leadId: string) {
    const lead = await this.#repositories.leads.find(leadId)
    if (lead === null) throw new E_NOT_FOUND(['lead', leadId])
    return lead
  }
}
