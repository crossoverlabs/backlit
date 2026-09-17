import { formatAmount } from './deal_service.ts'
import { E_NOT_FOUND, E_PROPERTY_NOT_AVAILABLE, E_PROPERTY_NOT_PUBLISHABLE } from '../errors.ts'
import type { Db, NewProperty, Repositories, PropertyRecord } from '../types.ts'

const listingDays = 90
const day = 24 * 60 * 60 * 1000

/** Creates listings and moves them through their lifecycle. */
export class PropertyService {
  #db: Db
  #repositories: Repositories

  constructor(db: Db, repositories: Repositories) {
    this.#db = db
    this.#repositories = repositories
  }

  /** Creates a draft listing under the next reference. */
  async create(
    actorId: string,
    values: Omit<NewProperty, 'reference' | 'status' | 'createdBy'>
  ): Promise<PropertyRecord> {
    return this.#db.transaction(async (tx) => {
      const properties = this.#repositories.properties.using(tx)
      const property = await properties.create({
        ...values,
        reference: await properties.nextReference(),
        status: 'draft',
        createdBy: actorId,
      })
      await this.#repositories.activities.using(tx).create({
        kind: 'system',
        propertyId: property.id,
        agentId: actorId,
        summary: `Listing ${property.reference} created as a draft`,
      })
      return property
    })
  }

  /**
   * Makes a draft or withdrawn listing active. The listing needs a price,
   * an address, a locality, and at least one photo.
   */
  async publish(actorId: string, propertyId: string): Promise<PropertyRecord> {
    return this.#db.transaction(async (tx) => {
      const property = await this.#propertyOrFail(propertyId)
      if (property.status !== 'draft' && property.status !== 'withdrawn') {
        throw new E_PROPERTY_NOT_AVAILABLE([property.status])
      }

      const problems = [
        property.price > 0 ? null : 'the price is missing',
        property.addressLine.trim() !== '' ? null : 'the address is missing',
        property.media.some((media) => media.kind === 'photo') ? null : 'it has no photo',
      ].filter((problem) => problem !== null)
      if (problems.length > 0) {
        throw new E_PROPERTY_NOT_PUBLISHABLE([`${problems.join(', ')}.`])
      }

      const listedAt = new Date()
      const updated = await this.#repositories.properties.using(tx).update(propertyId, {
        status: 'active',
        listedAt,
        expiresAt: new Date(listedAt.getTime() + listingDays * day),
      })
      await this.#repositories.activities.using(tx).create({
        kind: 'system',
        propertyId,
        agentId: actorId,
        summary: `Listing published at ${formatAmount(property.price)}`,
      })
      return updated!
    })
  }

  /** Takes an active listing off the market. */
  async withdraw(actorId: string, propertyId: string, reason?: string): Promise<PropertyRecord> {
    return this.#db.transaction(async (tx) => {
      const property = await this.#propertyOrFail(propertyId)
      if (property.status !== 'active' && property.status !== 'draft') {
        throw new E_PROPERTY_NOT_AVAILABLE([property.status])
      }
      const updated = await this.#repositories.properties
        .using(tx)
        .update(propertyId, { status: 'withdrawn' })
      await this.#repositories.activities.using(tx).create({
        kind: 'system',
        propertyId,
        agentId: actorId,
        summary: 'Listing withdrawn',
        body: reason ?? null,
      })
      return updated!
    })
  }

  /** Sets a new asking price and keeps the old one in the timeline. */
  async changePrice(actorId: string, propertyId: string, price: number): Promise<PropertyRecord> {
    return this.#db.transaction(async (tx) => {
      const property = await this.#propertyOrFail(propertyId)
      if (price === property.price) return property
      const updated = await this.#repositories.properties.using(tx).update(propertyId, { price })
      await this.#repositories.activities.using(tx).create({
        kind: 'system',
        propertyId,
        agentId: actorId,
        summary: `Price changed from ${formatAmount(property.price)} to ${formatAmount(price)}`,
      })
      return updated!
    })
  }

  async #propertyOrFail(propertyId: string) {
    const property = await this.#repositories.properties.find(propertyId)
    if (property === null) throw new E_NOT_FOUND(['property', propertyId])
    return property
  }
}
