/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { StandardSchemaV1 } from '@standard-schema/spec'
import type { Block } from '@usebacklit/protocol'

import packageJson from '../../package.json' with { type: 'json' }
import { App, Context, HttpData, type Resolver, type Resource, type User } from '../../src/main.ts'

/**
 * The tests render a `note` block, as an app renders the blocks that it
 * declares. `protocol` names no block, so the tests declare one.
 */
declare module '@usebacklit/protocol' {
  interface Blocks {
    note: { kind: 'note'; title: string }
  }
}

/**
 * The release version of the packages, which each Backlit response carries.
 */
export const VERSION = packageJson.version

/**
 * A `note` block with a title.
 */
export function note(title: string): Block {
  return { kind: 'note', title }
}

/**
 * A Standard Schema that refuses each input with the issues that the test
 * gives, as a library such as valibot gives them.
 */
export function schemaWithIssues(issues: StandardSchemaV1.Issue[]): StandardSchemaV1 {
  return {
    '~standard': {
      version: 1,
      vendor: 'tests',
      validate: () => ({ issues }),
    },
  }
}

/**
 * A resolver over the resources of a test, as the resolver of an app finds a
 * view, a zone or an action of a resource by its name.
 */
export class ResourcesResolver implements Resolver {
  #resources: Map<string, Resource>

  constructor(resources: Resource[]) {
    this.#resources = new Map(resources.map((resource) => [resource.name, resource]))
  }

  async view(address: { resource: string; view: string }) {
    return this.#resources.get(address.resource)?.findView(address.view) ?? null
  }

  async zone(address: { resource: string; zone: string }) {
    return this.#resources.get(address.resource)?.findZone(address.zone) ?? null
  }

  async action(address: { resource: string; action: string }) {
    return this.#resources.get(address.resource)?.findAction(address.action) ?? null
  }
}

/**
 * The `App` of the core over the resources of a test.
 */
export function appOf(...resources: Resource[]): App {
  return new App(new ResourcesResolver(resources))
}

/**
 * The context of a call from a user, as an integration makes it before the
 * core runs the call. `http` gives the HTTP data, when the call came over
 * HTTP.
 */
export function contextOf(
  kind: 'view' | 'zone' | 'action',
  options: { http?: HttpData; user?: User } = {}
): Context {
  return new Context({
    protocol: 'backlit',
    kind,
    resource: 'invoices',
    name: 'call',
    isPublic: false,
    user: options.user ?? {},
    ...(options.http === undefined ? {} : { http: options.http }),
  })
}

/**
 * The context of a call from a guest: it has no user.
 */
export function guestContextOf(kind: 'view' | 'zone' | 'action'): Context {
  return new Context({
    protocol: 'backlit',
    kind,
    resource: 'invoices',
    name: 'call',
    isPublic: false,
  })
}

/**
 * The HTTP data of a call with the headers that the test gives, as an adapter
 * maps a request to `ctx.http`. The call has no cookies and no body.
 */
export function httpDataOf(headers: Record<string, string> = {}): HttpData {
  return new HttpData({
    method: 'GET',
    url: new URL('https://example.com/backlit/zones/invoices/payments/7'),
    headers: new Headers(headers),
    ip: undefined,
    cookies: { get: () => null, set: () => {}, delete: () => {} },
    bodyparser: { body: async () => undefined },
    raw: undefined,
  })
}
