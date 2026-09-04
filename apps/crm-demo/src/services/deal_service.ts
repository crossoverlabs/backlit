import { dealStage } from '../enums/main.ts'
import { E_NOT_FOUND, E_OFFER_NOT_OPEN, E_INVALID_STAGE_CHANGE } from '../errors.ts'
import type {
  Db,
  Tx,
  DealRecord,
  OfferInput,
  OfferRecord,
  Repositories,
  CloseWonInput,
  CloseLostInput,
  ExtractEnumValue,
} from '../types.ts'

type Stage = ExtractEnumValue<typeof dealStage>

/** The stages a deal can be moved to by hand. Closing has its own methods. */
const openStages: readonly Stage[] = ['inquiry', 'viewing', 'offer', 'negotiation', 'agreement']

/** Runs a deal through its pipeline: stages, offers, and closing. */
export class DealService {
  #db: Db
  #repositories: Repositories

  constructor(db: Db, repositories: Repositories) {
    this.#db = db
    this.#repositories = repositories
  }

  /**
   * Moves a deal to another open stage. Agreement needs an accepted offer.
   * A closed deal does not move.
   */
  async moveStage(actorId: string, dealId: string, stage: Stage): Promise<DealRecord> {
    return this.#db.transaction(async (tx) => {
      const deal = await this.#dealOrFail(dealId)
      if (!openStages.includes(stage)) {
        throw new E_INVALID_STAGE_CHANGE(['Use close won or close lost to close a deal.'])
      }
      if (!openStages.includes(deal.stage)) {
        throw new E_INVALID_STAGE_CHANGE([`Deal ${deal.reference} is closed.`])
      }
      if (stage === deal.stage) return deal

      if (stage === 'agreement') {
        const accepted = deal.offers.find((offer) => offer.status === 'accepted')
        if (accepted === undefined) {
          throw new E_INVALID_STAGE_CHANGE(['Agreement needs an accepted offer.'])
        }
      }

      return this.#changeStage(tx, actorId, deal, stage)
    })
  }

  /**
   * Records an offer or a counter offer. The other side's open offer
   * becomes countered. The deal moves to offer, or to negotiation when this
   * answers an earlier offer.
   */
  async recordOffer(actorId: string, dealId: string, input: OfferInput): Promise<OfferRecord> {
    return this.#db.transaction(async (tx) => {
      const deals = this.#repositories.deals.using(tx)
      const deal = await this.#dealOrFail(dealId)
      if (!openStages.includes(deal.stage)) {
        throw new E_INVALID_STAGE_CHANGE([`Deal ${deal.reference} is closed.`])
      }

      const now = new Date()
      const open = deal.offers.filter(
        (offer) => offer.status === 'submitted' || offer.status === 'countered'
      )
      for (const previous of open) {
        if (previous.side !== input.side) {
          await deals.updateOffer(previous.id, { status: 'countered', respondedAt: now })
        }
      }

      const offer = await deals.addOffer({
        dealId,
        side: input.side,
        amount: input.amount,
        currency: deal.currency,
        status: 'submitted',
        submittedAt: now,
        expiresAt: input.expiresAt ?? null,
        conditions: input.conditions ?? null,
        createdBy: actorId,
      })

      const answered = deal.offers.length > 0
      const target: Stage = answered ? 'negotiation' : 'offer'
      if (stageIndex(deal.stage) < stageIndex(target)) {
        await this.#changeStage(tx, actorId, deal, target)
      }

      await this.#repositories.activities.using(tx).create({
        kind: 'system',
        dealId,
        agentId: actorId,
        summary: `${input.side === 'buyer' ? 'Buyer' : 'Seller'} offered ${formatAmount(input.amount)}`,
        body: input.conditions ?? null,
      })
      return offer
    })
  }

  /**
   * Accepts, rejects, or withdraws an open offer. An accepted offer sets
   * the agreed price, rejects the other open offers, moves the deal to
   * agreement, and puts the property under offer.
   */
  async respondToOffer(
    actorId: string,
    offerId: string,
    response: 'accept' | 'reject' | 'withdraw'
  ): Promise<OfferRecord> {
    return this.#db.transaction(async (tx) => {
      const deals = this.#repositories.deals.using(tx)
      const offer = await deals.findOffer(offerId)
      if (offer === null) throw new E_NOT_FOUND(['offer', offerId])
      if (offer.status !== 'submitted' && offer.status !== 'countered') {
        throw new E_OFFER_NOT_OPEN([offer.status])
      }
      const deal = await this.#dealOrFail(offer.dealId)
      const now = new Date()

      if (response !== 'accept') {
        const updated = await deals.updateOffer(offerId, {
          status: response === 'reject' ? 'rejected' : 'withdrawn',
          respondedAt: now,
        })
        await this.#repositories.activities.using(tx).create({
          kind: 'system',
          dealId: deal.id,
          agentId: actorId,
          summary: `Offer of ${formatAmount(offer.amount)} ${response === 'reject' ? 'rejected' : 'withdrawn'}`,
        })
        return updated!
      }

      const accepted = await deals.updateOffer(offerId, { status: 'accepted', respondedAt: now })
      await deals.rejectOpenOffers(deal.id, offerId, now)
      await deals.update(deal.id, { agreedPrice: offer.amount })
      await this.#repositories.properties
        .using(tx)
        .update(deal.propertyId, { status: 'under_offer' })
      await this.#changeStage(tx, actorId, deal, 'agreement')
      await this.#repositories.activities.using(tx).create({
        kind: 'system',
        dealId: deal.id,
        agentId: actorId,
        summary: `Offer of ${formatAmount(offer.amount)} accepted`,
      })
      return accepted!
    })
  }

  /**
   * Closes the deal as won. The property becomes sold or let, the
   * commission is computed, and the other open deals on the property close
   * as lost.
   */
  async closeWon(actorId: string, dealId: string, input: CloseWonInput): Promise<DealRecord> {
    return this.#db.transaction(async (tx) => {
      const deals = this.#repositories.deals.using(tx)
      const activities = this.#repositories.activities.using(tx)
      const deal = await this.#dealOrFail(dealId)
      if (!openStages.includes(deal.stage)) {
        throw new E_INVALID_STAGE_CHANGE([`Deal ${deal.reference} is closed.`])
      }

      const accepted = deal.offers.find((offer) => offer.status === 'accepted')
      const agreedPrice = input.agreedPrice ?? accepted?.amount ?? deal.agreedPrice
      if (agreedPrice === null || agreedPrice === undefined) {
        throw new E_INVALID_STAGE_CHANGE(['Closing as won needs an agreed price.'])
      }

      const sale = deal.property.listingType === 'sale'
      const commissionRate = sale ? (input.commissionRate ?? deal.commissionRate ?? 1) : null
      const commissionAmount = sale
        ? Math.round((agreedPrice * commissionRate!) / 100)
        : agreedPrice

      const closedOn = input.closedOn.toISOString().slice(0, 10)
      const updated = await deals.update(dealId, {
        stage: 'closed_won',
        stageChangedAt: new Date(),
        agreedPrice,
        commissionRate,
        commissionAmount,
        closedOn,
        expectedCloseOn: null,
      })
      await activities.create({
        kind: 'stage_change',
        dealId,
        agentId: actorId,
        summary: `Stage changed from ${deal.stage} to closed_won`,
        body: `Agreed at ${formatAmount(agreedPrice)}. Commission ${formatAmount(commissionAmount)}.`,
      })

      await this.#repositories.properties
        .using(tx)
        .update(deal.propertyId, { status: sale ? 'sold' : 'let' })
      await activities.create({
        kind: 'system',
        propertyId: deal.propertyId,
        agentId: actorId,
        summary: `${sale ? 'Sold' : 'Let'} through deal ${deal.reference} at ${formatAmount(agreedPrice)}`,
      })

      const reason = await this.#repositories.lostReasons.findByLabel(
        'Property sold to another buyer'
      )
      for (const other of await deals.openOnProperty(deal.propertyId, dealId)) {
        await deals.update(other.id, {
          stage: 'closed_lost',
          stageChangedAt: new Date(),
          closedOn,
          lostReasonId: reason?.id ?? null,
          lostNote: `Property went to deal ${deal.reference}`,
          expectedCloseOn: null,
        })
        await activities.create({
          kind: 'stage_change',
          dealId: other.id,
          agentId: actorId,
          summary: `Stage changed from ${other.stage} to closed_lost`,
          body: `Property went to deal ${deal.reference}`,
        })
      }

      return updated!
    })
  }

  /**
   * Closes the deal as lost. When this deal had the property under offer,
   * the property returns to active.
   */
  async closeLost(actorId: string, dealId: string, input: CloseLostInput): Promise<DealRecord> {
    return this.#db.transaction(async (tx) => {
      const deals = this.#repositories.deals.using(tx)
      const deal = await this.#dealOrFail(dealId)
      if (!openStages.includes(deal.stage)) {
        throw new E_INVALID_STAGE_CHANGE([`Deal ${deal.reference} is closed.`])
      }
      const reason = await this.#repositories.lostReasons.find(input.lostReasonId)
      if (reason === null) throw new E_NOT_FOUND(['lost reason', input.lostReasonId])

      const updated = await deals.update(dealId, {
        stage: 'closed_lost',
        stageChangedAt: new Date(),
        closedOn: new Date().toISOString().slice(0, 10),
        lostReasonId: input.lostReasonId,
        lostNote: input.note ?? null,
        expectedCloseOn: null,
      })
      await this.#repositories.activities.using(tx).create({
        kind: 'stage_change',
        dealId,
        agentId: actorId,
        summary: `Stage changed from ${deal.stage} to closed_lost`,
        body: input.note === undefined ? reason.label : `${reason.label}. ${input.note}`,
      })

      if (deal.stage === 'agreement') {
        await this.#repositories.properties.using(tx).update(deal.propertyId, { status: 'active' })
      }
      return updated!
    })
  }

  async #changeStage(tx: Tx, actorId: string, deal: DealRecord, stage: Stage) {
    const updated = await this.#repositories.deals
      .using(tx)
      .update(deal.id, { stage, stageChangedAt: new Date() })
    await this.#repositories.activities.using(tx).create({
      kind: 'stage_change',
      dealId: deal.id,
      agentId: actorId,
      summary: `Stage changed from ${deal.stage} to ${stage}`,
    })
    return updated!
  }

  async #dealOrFail(dealId: string) {
    const deal = await this.#repositories.deals.find(dealId)
    if (deal === null) throw new E_NOT_FOUND(['deal', dealId])
    return deal
  }
}

function stageIndex(stage: Stage) {
  return dealStage.values.indexOf(stage)
}

/** Rupees with Indian digit grouping, for activity text. */
export function formatAmount(amount: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
}
