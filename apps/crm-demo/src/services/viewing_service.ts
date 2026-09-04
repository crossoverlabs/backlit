import {
  E_NOT_FOUND,
  E_VIEWING_CONFLICT,
  E_PROPERTY_NOT_AVAILABLE,
  E_VIEWING_NOT_SCHEDULED,
} from '../errors.ts'
import type {
  Db,
  Tx,
  Repositories,
  ViewingRecord,
  ExtractEnumValue,
  ScheduleViewingInput,
} from '../types.ts'
import type { interestLevel } from '../enums/main.ts'

/** Schedules viewings and records what happened at them. */
export class ViewingService {
  #db: Db
  #repositories: Repositories

  constructor(db: Db, repositories: Repositories) {
    this.#db = db
    this.#repositories = repositories
  }

  /**
   * Books a viewing. The agent must be free in the slot. Without a deal id,
   * the viewing joins the contact's open deal on the property when one
   * exists.
   */
  async schedule(actorId: string, input: ScheduleViewingInput): Promise<ViewingRecord> {
    return this.#db.transaction(async (tx) => {
      const property = await this.#repositories.properties.find(input.propertyId)
      if (property === null) throw new E_NOT_FOUND(['property', input.propertyId])
      if (property.status !== 'active' && property.status !== 'under_offer') {
        throw new E_PROPERTY_NOT_AVAILABLE([property.status])
      }
      const contact = await this.#repositories.contacts.find(input.contactId)
      if (contact === null) throw new E_NOT_FOUND(['contact', input.contactId])

      const durationMinutes = input.durationMinutes ?? 45
      await this.#assertFree(input.agentId, input.scheduledAt, durationMinutes)

      const dealId =
        input.dealId ??
        (await this.#repositories.deals.findOpen(input.propertyId, input.contactId))?.id ??
        null

      return this.#repositories.viewings.using(tx).create({
        propertyId: input.propertyId,
        contactId: input.contactId,
        agentId: input.agentId,
        dealId,
        scheduledAt: input.scheduledAt,
        durationMinutes,
        status: 'scheduled',
        createdBy: actorId,
      })
    })
  }

  /**
   * Records the outcome of a viewing. A linked deal still at inquiry moves
   * to the viewing stage.
   */
  async complete(
    actorId: string,
    viewingId: string,
    outcome: { interestLevel: ExtractEnumValue<typeof interestLevel>; feedback?: string }
  ): Promise<ViewingRecord> {
    return this.#db.transaction(async (tx) => {
      const viewing = await this.#scheduledOrFail(viewingId)
      const updated = await this.#repositories.viewings.using(tx).update(viewingId, {
        status: 'completed',
        interestLevel: outcome.interestLevel,
        feedback: outcome.feedback ?? null,
      })
      await this.#advanceDeal(tx, actorId, viewing.deal?.id ?? null)
      return updated!
    })
  }

  async cancel(actorId: string, viewingId: string, reason: string): Promise<ViewingRecord> {
    return this.#db.transaction(async (tx) => {
      await this.#scheduledOrFail(viewingId)
      const updated = await this.#repositories.viewings
        .using(tx)
        .update(viewingId, { status: 'cancelled', cancelReason: reason })
      void actorId
      return updated!
    })
  }

  async noShow(actorId: string, viewingId: string): Promise<ViewingRecord> {
    return this.#db.transaction(async (tx) => {
      await this.#scheduledOrFail(viewingId)
      const updated = await this.#repositories.viewings
        .using(tx)
        .update(viewingId, { status: 'no_show' })
      void actorId
      return updated!
    })
  }

  /** Moves a scheduled viewing to another slot the agent is free in. */
  async reschedule(
    actorId: string,
    viewingId: string,
    scheduledAt: Date,
    durationMinutes?: number
  ): Promise<ViewingRecord> {
    return this.#db.transaction(async (tx) => {
      const viewing = await this.#scheduledOrFail(viewingId)
      const duration = durationMinutes ?? viewing.durationMinutes
      await this.#assertFree(viewing.agentId, scheduledAt, duration, viewingId)
      const updated = await this.#repositories.viewings
        .using(tx)
        .update(viewingId, { scheduledAt, durationMinutes: duration })
      void actorId
      return updated!
    })
  }

  async #advanceDeal(tx: Tx, actorId: string, dealId: string | null) {
    if (dealId === null) return
    const deals = this.#repositories.deals.using(tx)
    const deal = await deals.find(dealId)
    if (deal === null || deal.stage !== 'inquiry') return

    await deals.update(dealId, { stage: 'viewing', stageChangedAt: new Date() })
    await this.#repositories.activities.using(tx).create({
      kind: 'stage_change',
      dealId,
      agentId: actorId,
      summary: 'Stage changed from inquiry to viewing',
    })
  }

  async #assertFree(agentId: string, scheduledAt: Date, durationMinutes: number, except?: string) {
    const conflicts = await this.#repositories.viewings.conflicts(
      agentId,
      scheduledAt,
      durationMinutes,
      except
    )
    const first = conflicts[0]
    if (first !== undefined) {
      throw new E_VIEWING_CONFLICT([
        first.agent.name,
        first.scheduledAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      ])
    }
  }

  async #scheduledOrFail(viewingId: string) {
    const viewing = await this.#repositories.viewings.find(viewingId)
    if (viewing === null) throw new E_NOT_FOUND(['viewing', viewingId])
    if (viewing.status !== 'scheduled') throw new E_VIEWING_NOT_SCHEDULED([viewing.status])
    return viewing
  }
}
