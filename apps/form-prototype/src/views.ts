/*
 * THROWAWAY PROTOTYPE — a fake producer.
 *
 * Stands in for a real view resolver. This revision is the condition probe: a
 * condition at every level (section, panel, run of fields, one field), the
 * structured grammar (`ref`, `not`, `some`), enable beside reveal, and
 * pre-filled initial data that must trigger conditions on first render.
 */

import type { Field, FormNode, FormZoneNode } from './protocol.ts'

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

export function formView(): FormNode {
  return {
    kind: 'form',
    id: 'create',
    resource: 'orders',
    view: 'create',
    action: 'orders.place',
    title: 'New order',
    description:
      'The condition probe: reveal and enable at every level, against pre-filled data.',
    // `accountType` opens as company on purpose: the company panel must be
    // there on the first paint, before any interaction.
    initial: {
      // Server context with no visible control: carried by a hidden field,
      // so it has an owner like every other draft key.
      channel: 'summer-campaign',
      accountType: 'company',
      name: '',
      promoCode: '',
      legalName: '',
      taxExempt: false,
      exemptionId: '',
      billingName: '',
      budget: 1000,
      estimate: 800,
      justification: '',
      shipPackage: false,
      deliveryNotes: '',
      giftMessage: '',
      shipTo: { line1: '', country: '' },
      lines: [{ product: '', quantity: 1, isGift: false, giftNote: '' }],
    },
    slots: {
      content: [
        {
          kind: 'section',
          title: 'Customer',
          description: 'A panel reveal, a run reveal with not(), and one field-level reveal.',
          slots: {
            content: [
              {
                kind: 'form-fields',
                rows: [['accountType', 'name']],
                fields: [
                  { kind: 'hidden', key: 'channel' },
                  {
                    // Revealed by the hidden field: server context drives a
                    // condition without any visible control existing for it.
                    kind: 'text',
                    key: 'promoCode',
                    label: 'Promo code',
                    description: 'Offered because the hidden channel says summer-campaign.',
                    reveal: { path: 'channel', op: 'eq', value: 'summer-campaign' },
                  },
                  {
                    kind: 'enum',
                    key: 'accountType',
                    label: 'Account type',
                    options: [
                      { value: 'individual', label: 'Individual' },
                      { value: 'company', label: 'Company' },
                    ],
                  },
                  { kind: 'text', key: 'name', label: 'Full name' },
                  {
                    kind: 'boolean',
                    key: 'shipPackage',
                    label: 'Ship the package',
                    description: 'Reveals the shipping section, enables the courier note.',
                    inputHint: 'toggle',
                  },
                  {
                    // Field-level reveal: this one comes and goes while its
                    // run siblings stay. Its condition reads `taxExempt`,
                    // which lives inside the company panel — so when that
                    // panel hides, the kept value must still hold this open.
                    kind: 'text',
                    key: 'exemptionId',
                    label: 'Tax exemption id',
                    description: 'Shown while "tax exempt" holds, even if that toggle is hidden.',
                    reveal: { path: 'taxExempt', op: 'truthy' },
                  },
                ],
              },
              {
                kind: 'panel',
                title: 'Company details',
                description: 'Panel-level reveal. Pre-filled data opens this on first render.',
                reveal: { path: 'accountType', op: 'eq', value: 'company' },
                slots: {
                  content: [
                    {
                      kind: 'form-fields',
                      fields: [
                        { kind: 'text', key: 'legalName', label: 'Legal name' },
                        {
                          kind: 'boolean',
                          key: 'taxExempt',
                          label: 'Tax exempt',
                          inputHint: 'toggle',
                        },
                      ],
                    },
                  ],
                },
              },
              {
                kind: 'form-fields',
                // Run-level reveal through `not`: the individual's billing
                // name shows exactly when the company panel does not.
                reveal: { not: { path: 'accountType', op: 'eq', value: 'company' } },
                fields: [{ kind: 'text', key: 'billingName', label: 'Billing name' }],
              },
            ],
          },
        },

        {
          kind: 'section',
          title: 'Budget',
          description: 'A run revealed by comparing two fields (ref, not a literal).',
          slots: {
            content: [
              {
                kind: 'form-fields',
                rows: [['budget', 'estimate']],
                fields: [
                  { kind: 'number', key: 'budget', label: 'Budget', format: 'currency' },
                  { kind: 'number', key: 'estimate', label: 'Estimate', format: 'currency' },
                ],
              },
              {
                kind: 'form-fields',
                reveal: { path: 'estimate', op: 'gt', ref: 'budget' },
                fields: [
                  {
                    kind: 'text',
                    key: 'justification',
                    label: 'Why over budget?',
                    description: 'Revealed by estimate > budget.',
                  },
                ],
              },
            ],
          },
        },

        {
          kind: 'section',
          title: 'Shipping',
          description: 'Section-level reveal. Its zones must not fetch while hidden.',
          reveal: { path: 'shipPackage', op: 'truthy' },
          slots: {
            content: [
              {
                kind: 'form-group',
                key: 'shipTo',
                label: 'Shipping address',
                fields: [
                  { kind: 'text', key: 'line1', label: 'Address line 1' },
                  { kind: 'enum', key: 'country', label: 'Country', options: COUNTRIES },
                ],
              },
              zoneShell('region'),
              zoneShell('city'),
            ],
          },
        },

        {
          kind: 'form-fields',
          // Enable, not reveal: always visible, greyed until shipping is on.
          // Its value must be kept while disabled and stripped from submit.
          enable: { path: 'shipPackage', op: 'truthy' },
          fields: [
            {
              kind: 'text',
              key: 'deliveryNotes',
              label: 'Note for the courier',
              description: 'Disabled until the package ships. A disabled value does not submit.',
            },
          ],
        },

        {
          kind: 'section',
          title: 'Basket',
          description: 'A repeater with a row-scoped field reveal, and some() over the rows.',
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
                  {
                    // Row-scoped: this row's own `isGift`, not the form's.
                    kind: 'text',
                    key: 'giftNote',
                    label: 'Gift note',
                    reveal: { path: 'isGift', op: 'truthy' },
                  },
                ],
              },
              {
                kind: 'panel',
                title: 'Gift options',
                description: 'Revealed while any line is a gift.',
                reveal: { some: { path: 'lines', where: { path: 'isGift', op: 'truthy' } } },
                slots: {
                  content: [
                    {
                      kind: 'form-fields',
                      fields: [
                        { kind: 'text', key: 'giftMessage', label: 'Message on the card' },
                      ],
                    },
                  ],
                },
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
 * whatever its callback produced for an empty draft.
 */
function zoneShell(id: 'region' | 'city' | 'totals'): FormZoneNode {
  return resolveZone(id, {})!
}

/**
 * Re-produces one zone from the projection it declared. `draft` holds only the
 * paths in `needs` — the whole point of the exercise. A zone per level of the
 * cascade: `region` reads the country; `city` reads the country and the state.
 * Neither knows the other exists.
 */
export function resolveZone(id: string, draft: Record<string, unknown>): FormZoneNode | undefined {
  /*
   * `produces` is derived here from the fields being emitted, standing in for
   * the SDK doing it at emit. An author never writes this.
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

  return undefined
}

function readPath(source: Record<string, unknown>, path: string): unknown {
  return path.split('.').reduce<unknown>((value, part) => {
    if (value === null || typeof value !== 'object') return undefined
    return (value as Record<string, unknown>)[part]
  }, source)
}
