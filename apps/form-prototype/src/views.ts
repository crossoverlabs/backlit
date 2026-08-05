/*
 * THROWAWAY PROTOTYPE — a fake producer.
 *
 * Stands in for a real view resolver. The point is not the data, it is the
 * shape of the exchange: the whole form on first load, and one zone re-produced
 * from a projection of the draft.
 */

import type { Condition, Field, FormNode, FormZoneNode } from './protocol.ts'

/** A fake registry. The client is never given this — only what a lookup returns. */
const TAXPAYERS: Record<string, Record<string, unknown>> = {
  ABCDE1234F: {
    legalName: 'Harminder Virk',
    category: 'Individual',
    jurisdiction: 'Mumbai',
    status: 'Active',
  },
  ZZZZZ9999Z: {
    legalName: 'Crossover Labs Pvt Ltd',
    category: 'Company',
    jurisdiction: 'Bengaluru',
    status: 'Dormant',
  },
}

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

const PRODUCTS = [
  { value: 'desk', label: 'Standing desk' },
  { value: 'chair', label: 'Task chair' },
  { value: 'lamp', label: 'Desk lamp' },
]

/** What each product costs. The client is never told; the total comes back computed. */
const PRICES: Record<string, number> = { desk: 480, chair: 260, lamp: 75 }

const COUNTRIES = [
  { value: 'US', label: 'United States' },
  { value: 'IN', label: 'India' },
  { value: 'GB', label: 'United Kingdom' },
]

/** Countries with no administrative region worth asking for are simply absent. */
const STATES: Record<string, { value: string; label: string }[]> = {
  US: [
    { value: 'CA', label: 'California' },
    { value: 'NY', label: 'New York' },
  ],
  IN: [
    { value: 'MH', label: 'Maharashtra' },
    { value: 'KA', label: 'Karnataka' },
  ],
}

const CITIES: Record<string, { value: string; label: string }[]> = {
  'US:CA': [
    { value: 'la', label: 'Los Angeles' },
    { value: 'sf', label: 'San Francisco' },
  ],
  'US:NY': [
    { value: 'nyc', label: 'New York City' },
    { value: 'buf', label: 'Buffalo' },
  ],
  'IN:MH': [
    { value: 'mum', label: 'Mumbai' },
    { value: 'pun', label: 'Pune' },
  ],
  'IN:KA': [
    { value: 'blr', label: 'Bengaluru' },
    { value: 'mys', label: 'Mysuru' },
  ],
}

/** What a country calls its regions. The server knows; the client cannot. */
const REGION_LABEL: Record<string, string> = { US: 'State', IN: 'State' }

/**
 * The reveal condition repeated on both blocks of the shipping panel. Written
 * out rather than hoisted, so the duplication the design forces is visible in
 * the payload instead of hidden behind a helper.
 */
const WHEN_SHIPPING = { shipPackage: true }

export function formView(): FormNode {
  return {
    kind: 'form',
    id: 'create',
    resource: 'orders',
    view: 'create',
    action: 'orders.place',
    title: 'New order',
    description: 'Probes reveal-on-the-client and re-produce-on-the-server in one screen.',
    initial: {
      name: '',
      email: '',
      panNumber: '',
      shipPackage: false,
      shipTo: { line1: '', country: '' },
      lines: [{ product: '', quantity: 1, isGift: false, giftNote: '' }],
    },
    slots: {
      content: [
        {
          kind: 'panel',
          title: 'Customer',
          slots: {
            content: [
              {
                kind: 'form-fields',
                rows: [['name', 'email']],
                fields: [
                  { kind: 'text', key: 'name', label: 'Full name' },
                  { kind: 'text', key: 'email', label: 'Email', format: 'email' },
                  {
                    kind: 'text',
                    key: 'panNumber',
                    label: 'PAN',
                    description: 'Try ABCDE1234F or ZZZZZ9999Z. Details are shown, not filled.',
                  },
                  {
                    kind: 'boolean',
                    key: 'shipPackage',
                    label: 'Ship the package',
                    description: 'Reveals the shipping details. No request is made.',
                    inputHint: 'toggle',
                  },
                ],
              },
              zoneShell('taxpayer'),
            ],
          },
        },
        {
          kind: 'panel',
          title: 'Shipping',
          description: 'Revealed on the client; its regions come from the server.',
          slots: {
            content: [
              {
                kind: 'form-group',
                key: 'shipTo',
                label: 'Shipping address',
                reveal: WHEN_SHIPPING,
                fields: [
                  { kind: 'text', key: 'line1', label: 'Address line 1' },
                  { kind: 'enum', key: 'country', label: 'Country', options: COUNTRIES },
                ],
              },
              zoneShell('region', WHEN_SHIPPING),
              zoneShell('city', WHEN_SHIPPING),
            ],
          },
        },
        {
          kind: 'panel',
          title: 'Basket',
          description: 'A repeater, a per-row conditional, and a total the server computes.',
          slots: {
            content: [
              {
                kind: 'form-repeater',
                key: 'lines',
                label: 'Line items',
                addLabel: 'Add a line',
                fields: [
                  { kind: 'enum', key: 'product', label: 'Product', options: PRODUCTS },
                  { kind: 'number', key: 'quantity', label: 'Qty', format: 'integer' },
                  { kind: 'boolean', key: 'isGift', label: 'Gift', inputHint: 'checkbox' },
                  { kind: 'text', key: 'giftNote', label: 'Gift note' },
                ],
                // Against this row's own `isGift`, not the form's.
                rowReveal: { giftNote: { isGift: true } },
              },
              zoneShell('totals'),
            ],
          },
        },
        { kind: 'form-submit', label: 'Place order' },
      ],
    },
  }
}

/**
 * The zone as it leaves on the whole-view payload: identity and `needs`, with
 * whatever its callback produced. Reveal sits on the zone too, so a hidden
 * region does not fetch.
 */
function zoneShell(id: 'region' | 'city' | 'totals' | 'taxpayer', reveal?: Condition): FormZoneNode {
  const zone = resolveZone(id, {})!
  return reveal ? { ...zone, reveal } : zone
}

/**
 * Re-produces one zone from the projection it declared. `draft` holds only the
 * paths in `needs` — the whole point of the exercise.
 */
/**
 * A zone per level of the cascade. `region` reads the country; `city` reads the
 * country and the state. Neither has to know the other exists — a zone whose
 * needs are not all filled is never called, so `city` simply does not run until
 * a state has been chosen.
 */
export function resolveZone(id: string, draft: Record<string, unknown>): FormZoneNode | undefined {
  /*
   * `produces` is derived here from the fields being emitted, standing in for the
   * SDK doing it at emit — each form-block builder knows its own keys and bubbles
   * them to the zone. An author never writes this.
   */
  const shell = (fields: Field[], needs: string[]): FormZoneNode => ({
    kind: 'zone',
    id,
    resource: 'orders',
    view: 'create',
    needs,
    produces: fields.map((field) => field.key),
    slots: { content: fields.length ? [{ kind: 'form-fields', fields }] : [] },
  })

  if (id === 'region') {
    const country = readPath(draft, 'shipTo.country')
    const options = typeof country === 'string' ? STATES[country] : undefined

    return shell(
      options
        ? [
            {
              kind: 'enum',
              key: 'shipTo.state',
              label: REGION_LABEL[country as string] ?? 'Region',
              options,
            },
          ]
        : [],
      ['shipTo.country']
    )
  }

  if (id === 'taxpayer') {
    const pan = readPath(draft, 'panNumber')
    const record = typeof pan === 'string' ? TAXPAYERS[pan.toUpperCase()] : undefined

    return {
      kind: 'zone',
      id: 'taxpayer',
      resource: 'orders',
      view: 'create',
      needs: ['panNumber'],
      // It writes nothing, so there is nothing to invalidate.
      produces: [],
      slots: {
        content: record
          ? [
              {
                kind: 'datalist',
                data: record,
                fields: [
                  { kind: 'text', key: 'legalName', label: 'Registered name' },
                  { kind: 'text', key: 'category', label: 'Category' },
                  { kind: 'text', key: 'jurisdiction', label: 'Jurisdiction' },
                  { kind: 'text', key: 'status', label: 'Status' },
                ],
              },
            ]
          : [],
      },
    }
  }

  if (id === 'totals') {
    const lines = readPath(draft, 'lines')
    const rows = Array.isArray(lines) ? (lines as Record<string, unknown>[]) : []

    let subtotal = 0
    for (const row of rows) {
      const price = PRICES[String(row.product)] ?? 0
      const quantity = Number(row.quantity)
      subtotal += price * (Number.isFinite(quantity) ? quantity : 0)
    }

    const gifts = rows.filter((row) => row.isGift === true || row.isGift === 'true').length
    const total = subtotal + (gifts > 0 ? 5 * gifts : 0)

    return {
      kind: 'zone',
      id: 'totals',
      resource: 'orders',
      view: 'create',
      needs: ['lines'],
      produces: [],
      slots: {
        content: [
          {
            kind: 'datalist',
            data: {
              subtotal: money.format(subtotal),
              giftWrap: gifts > 0 ? `${money.format(5 * gifts)} (${gifts})` : 'none',
              total: money.format(total),
            },
            fields: [
              { kind: 'text', key: 'subtotal', label: 'Subtotal' },
              { kind: 'text', key: 'giftWrap', label: 'Gift wrap' },
              { kind: 'text', key: 'total', label: 'Total' },
            ],
          },
        ],
      },
    }
  }

  if (id === 'city') {
    const country = readPath(draft, 'shipTo.country')
    const state = readPath(draft, 'shipTo.state')
    const options =
      typeof country === 'string' && typeof state === 'string'
        ? CITIES[`${country}:${state}`]
        : undefined

    return shell(
      options ? [{ kind: 'enum', key: 'shipTo.city', label: 'City', options }] : [],
      ['shipTo.country', 'shipTo.state']
    )
  }

  return undefined
}

function readPath(source: Record<string, unknown>, path: string): unknown {
  return path.split('.').reduce<unknown>((value, part) => {
    if (value === null || typeof value !== 'object') return undefined
    return (value as Record<string, unknown>)[part]
  }, source)
}
