import { E_NOT_FOUND } from '../errors.ts'
import type { LeadRow, ListResult, PropertyRow, Repositories, PaginatorState } from '../types.ts'

/** How far a price may sit outside a budget and still match. */
const tolerance = 0.1

/** Finds the listings that fit a lead and the leads that fit a listing. */
export class MatchingService {
  #repositories: Repositories

  constructor(repositories: Repositories) {
    this.#repositories = repositories
  }

  /**
   * Active listings a lead would want: the right listing type and property
   * type, enough bedrooms, a price near the budget, and one of the
   * preferred areas. Cheapest first.
   */
  async propertiesForLead(leadId: string, page: PaginatorState): Promise<ListResult<PropertyRow>> {
    const lead = await this.#repositories.leads.find(leadId)
    if (lead === null) throw new E_NOT_FOUND(['lead', leadId])
    if (lead.intent !== 'buy' && lead.intent !== 'rent') return { rows: [], total: 0 }

    return this.#repositories.properties.list({
      where: {
        status: ['active'],
        listingType: lead.intent === 'buy' ? 'sale' : 'rent',
        ...(lead.propertyType === null ? {} : { propertyType: [lead.propertyType] }),
        ...(lead.bedroomsMin === null ? {} : { bedroomsMin: lead.bedroomsMin }),
        ...(lead.budgetMin === null ? {} : { priceMin: lead.budgetMin * (1 - tolerance) }),
        ...(lead.budgetMax === null ? {} : { priceMax: lead.budgetMax * (1 + tolerance) }),
        areaIds: lead.preferredAreas.map((area) => area.id),
      },
      sort: [{ column: 'price', direction: 'asc' }],
      ...page,
    })
  }

  /**
   * Open leads a listing would suit: the matching intent and property type,
   * a bedroom need the listing meets, a budget that covers the price, and
   * the listing's area among the preferred ones. Newest first.
   */
  async leadsForProperty(propertyId: string, page: PaginatorState): Promise<ListResult<LeadRow>> {
    const property = await this.#repositories.properties.find(propertyId)
    if (property === null) throw new E_NOT_FOUND(['property', propertyId])

    return this.#repositories.leads.list({
      where: {
        status: ['new', 'contacted', 'qualified'],
        intent: [property.listingType === 'sale' ? 'buy' : 'rent'],
        propertyType: [property.propertyType],
        ...(property.bedrooms === null ? {} : { bedroomsMax: property.bedrooms }),
        budgetCovers: { price: property.price, tolerance },
        areaIds: [property.areaId],
      },
      sort: [{ column: 'createdAt', direction: 'desc' }],
      ...page,
    })
  }
}
