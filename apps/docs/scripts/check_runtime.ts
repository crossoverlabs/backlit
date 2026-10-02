import assert from 'node:assert/strict'
import {
  defineApp,
  HttpRequest,
  parseSearchParams,
  stringifySearchParams,
} from '@backlit/sdk'
import { app } from '../examples/runtime/basic/app.ts'
import stateResource from '../examples/state/table/orders.ts'
import { states } from '../examples/targets/lookup/params/states.ts'

assert.deepEqual(app.resourceNames(), ['orders'])
assert.equal(app.toManifest().areas.sales?.label, 'Sales')
const detail = await app.renderView('orders', 'detail', ['42'])
assert.equal(detail.kind, 'success')
const missingArgs = await app.renderView('orders', 'detail')
assert.equal(missingArgs.status, 404)
const zone = await app.renderZone('orders', 'summary')
assert.ok(zone.kind === 'success' && zone.node.id === 'orders_summary')
const missingZone = await app.renderZone('orders', 'missing')
assert.ok(missingZone.kind === 'error' && missingZone.code === 'E_ZONE_NOT_FOUND')
const lookup = await app.handleLookup('orders', 'search', 'Note')
assert.ok(lookup.kind === 'success')
assert.deepEqual(lookup.node.data, [{ id: '42', title: 'Notebook' }])
const rejected = await app.handleAction('orders', 'rename', { title: '' }, [
  '42',
])
assert.equal(rejected.status, 422)
const renamed = await app.handleAction(
  'orders',
  'rename',
  { title: 'New title' },
  ['42']
)
assert.equal(renamed.status, 200)

const http = new HttpRequest({
  query: () => ({}),
  headers: () => ({ 'x-maintenance': 'true' }),
  json: async () => ({}),
  formdata: async () => new FormData(),
  cookies: {
    get: async () => undefined,
    set: async () => {},
    delete: () => {},
  },
})
// Middleware rejects a request before endpoint lookup.
const maintenance = await app.renderView('missing', 'missing', [], { http })
assert.equal(maintenance.status, 503)
const resource = await app.loadResource('orders')
assert.deepEqual(
  resource.toAgentTools().map((tool) => [tool.name, tool.mutates]),
  [
    ['orders_detail', false],
    ['orders_search', false],
  ]
)

const stateApp = defineApp({
  middleware: [() => import('../examples/runtime/basic/demo_user.ts')],
  areas: {
    docs: {
      label: 'Docs',
      navigation: [],
      resources: {
        orders: async () => ({ default: stateResource }),
        states: async () => ({ default: states }),
      },
    },
  },
})
const search = parseSearchParams('?f[query]=Order&s[by]=-total&p[page]=1')
assert.deepEqual(parseSearchParams(stringifySearchParams(search)), search)
const response = await stateApp.renderView(
  'orders',
  'list',
  [],
  undefined,
  search
)
assert.ok(response.kind === 'success')
const panel = response.node.slots.content[0]!
assert.equal(panel.kind, 'panel')
if (panel.kind !== 'panel') throw new Error('Expected a panel')
const table = panel.slots.content[0]!
assert.equal(table.kind, 'table')
if (table.kind !== 'table') throw new Error('Expected a table')
assert.deepEqual(
  table.data.map((row) => row.total),
  [25, 12]
)
assert.equal(table.pagination?.total, 2)
const stateLookup = await stateApp.handleLookup('states', 'byCountry', '', [
  'US',
])
assert.equal(stateLookup.status, 200)
assert.ok(stateLookup.kind === 'success')
assert.deepEqual(stateLookup.node.data, [
  { code: 'CA', name: 'California' },
  { code: 'NY', name: 'New York' },
])
const missingCountry = await stateApp.handleLookup('states', 'byCountry', '')
assert.equal(missingCountry.status, 404)

console.log(
  'Checked documented app, middleware, lookup, action, zone, agent, and search flows.'
)
