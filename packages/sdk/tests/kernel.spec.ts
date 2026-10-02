/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { ONE_POINT_CHART_NODE, onePointChart, stubSchema } from './helpers.ts'

import { defineApp } from '../src/app.ts'
import { embed } from '../src/builders/embed.ts'
import { callout } from '../src/builders/callout.ts'
import { table } from '../src/builders/table.ts'
import { widget } from '../src/builders/widgets/widget.ts'
import { fields } from '../src/builders/fields/main.ts'
import { defineResource } from '../src/resource.ts'
import { HttpRequest } from '../src/http_request.ts'
import { E_WRONG_REQUEST_KIND } from '../src/errors.ts'
import type { RequestContext } from '../src/request_context.ts'
import type { Middleware, MiddlewareLoader } from '../src/types.ts'

/**
 * A middleware that signs a user in ([[0205]]), so a private address reaches
 * its resolver.
 */
const signIn: Middleware = async (ctx, next) => {
  ctx.user = {}
  return next()
}

/**
 * One app with every producer kind registered, and a spy on the contexts the
 * list resolver received — the way a spec observes whether and with what a
 * resolver ran. A user is signed in before the given middleware runs, unless
 * `signedIn` is `false`.
 */
function makeApp(middleware: MiddlewareLoader[] = [], { signedIn = true } = {}) {
  const customers = defineResource('customers', [fields.text('id'), fields.text('name')])
  const contexts: RequestContext<'view'>[] = []

  customers.view('list').use((ctx) => {
    contexts.push(ctx)
    return table([{ id: '1' }])
      .setFields([fields.text('id')])
      .onDefect(() => {})
  })

  customers.view('detail', ['id']).use(() => table([]).setFields([fields.text('id')]))

  // The overview, its stats zone, the create action, and the byCountry lookup
  // are public ([[0204]]). All other definitions are private.
  const stats = customers
    .zone('stats')
    .public()
    .use(() => widget().setTitle('Revenue').setChart(onePointChart()))

  customers
    .view('overview')
    .public()
    .use(() => [embed(stats)])

  customers
    .action('create', stubSchema<{ name: string }>())
    .public()
    .use((ctx) => ctx.notify(`Created ${ctx.data.name}.`))

  customers
    .lookup('picker')
    .use((_, lookup) =>
      lookup.setFields(customers.pick('id', 'name')).withData([{ id: '1', name: 'Ada' }])
    )

  customers
    .lookup('byCountry', { params: ['country'] })
    .public()
    .use((ctx, lookup) =>
      lookup
        .setFields(customers.pick('id', 'name'))
        .withData([{ id: ctx.paramValues.country, name: ctx.searchQuery }])
    )

  const app = defineApp({
    middleware: signedIn ? [load(signIn), ...middleware] : middleware,
    areas: {
      main: {
        label: 'Main',
        resources: { customers: async () => ({ default: customers }) },
        navigation: [],
      },
    },
  })

  return { app, contexts }
}

/**
 * An HTTP request with the given headers, the way a host adapter builds one.
 * The cookie jar holds nothing.
 */
function makeHttpRequest(headers: Record<string, string> = {}) {
  return new HttpRequest({
    query: () => ({}),
    headers: () => headers,
    json: async () => ({}),
    formdata: async () => new FormData(),
    cookies: {
      get: async () => undefined,
      set: async () => {},
      delete: () => {},
    },
  })
}

/** Wraps one middleware as the lazy import the app registers ([[0109]]). */
function load(middleware: Middleware): MiddlewareLoader {
  return async () => ({ default: middleware })
}

test.group('Kernel | address', () => {
  test('return one not-found code per address segment that can miss', async ({ assert }) => {
    const { app } = makeApp()

    const resourceMiss = { kind: 'error', status: 404, code: 'E_RESOURCE_NOT_FOUND' }
    const viewMiss = { kind: 'error', status: 404, code: 'E_VIEW_NOT_FOUND' }
    const actionMiss = { kind: 'error', status: 404, code: 'E_ACTION_NOT_FOUND' }

    assert.deepEqual(await app.renderView('ghosts', 'list'), resourceMiss)
    assert.deepEqual(await app.renderView('customers', 'missing'), viewMiss)

    // An address with the wrong arity does not exist ([[0094]]): an args tail
    // on a view without params, and a bare address on a view that declares one.
    assert.deepEqual(await app.renderView('customers', 'list', ['7']), viewMiss)
    assert.deepEqual(await app.renderView('customers', 'detail'), viewMiss)

    assert.deepEqual(await app.handleAction('ghosts', 'create', {}), resourceMiss)
    assert.deepEqual(await app.handleAction('customers', 'missing', {}), actionMiss)
    assert.deepEqual(await app.handleAction('customers', 'create', {}, ['7']), actionMiss)

    const lookupMiss = { kind: 'error', status: 404, code: 'E_LOOKUP_NOT_FOUND' }

    assert.deepEqual(await app.handleLookup('customers', 'missing', ''), lookupMiss)

    // The same arity rule as a view ([[0154]]): an args tail on a lookup
    // without params, and a bare address on a lookup that declares one.
    assert.deepEqual(await app.handleLookup('customers', 'picker', '', ['CA']), lookupMiss)
    assert.deepEqual(await app.handleLookup('customers', 'byCountry', ''), lookupMiss)

    assert.deepEqual(await app.handleLookup('customers', 'byCountry', 'ada', ['CA']), {
      kind: 'success',
      status: 200,
      node: {
        kind: 'lookup',
        fields: [
          { kind: 'text', name: 'id', label: '' },
          { kind: 'text', name: 'name', label: '' },
        ],
        data: [{ id: 'CA', name: 'ada' }],
      },
    })

    const zoneMiss = { kind: 'error', status: 404, code: 'E_ZONE_NOT_FOUND' }

    assert.deepEqual(await app.renderZone('ghosts', 'stats'), resourceMiss)
    assert.deepEqual(await app.renderZone('customers', 'missing'), zoneMiss)
    assert.deepEqual(await app.renderZone('customers', 'stats', ['7']), zoneMiss)
  })

  test('serve every producer kind through the app methods', async ({ assert }) => {
    const { app } = makeApp()

    const view = await app.renderView('customers', 'list')
    assert.equal(view.kind, 'success')
    if (view.kind === 'success') {
      assert.equal(view.node.name, 'list')
    }

    assert.deepEqual(await app.renderZone('customers', 'stats'), {
      kind: 'success',
      status: 200,
      node: {
        kind: 'zone',
        id: 'customers_stats',
        resource: 'customers',
        name: 'stats',
        slots: {
          content: [{ kind: 'widget', title: 'Revenue', chart: ONE_POINT_CHART_NODE }],
        },
      },
    })

    assert.deepEqual(await app.handleAction('customers', 'create', { name: 'Ada' }), {
      kind: 'success',
      status: 200,
      notifications: [{ text: 'Created Ada.' }],
    })

    assert.deepEqual(await app.handleLookup('customers', 'picker', 'ada'), {
      kind: 'success',
      status: 200,
      node: {
        kind: 'lookup',
        fields: [
          { kind: 'text', name: 'id', label: '' },
          { kind: 'text', name: 'name', label: '' },
        ],
        data: [{ id: '1', name: 'Ada' }],
      },
    })
  })
})

test.group('Kernel | middleware', () => {
  test('run middleware in registration order and load each module once', async ({ assert }) => {
    const order: string[] = []
    let loads = 0

    const first: Middleware = async (_, next) => {
      order.push('first')
      return next()
    }
    const second: Middleware = async (_, next) => {
      order.push('second')
      return next()
    }

    const { app } = makeApp([
      async () => {
        loads += 1
        return { default: first }
      },
      load(second),
    ])

    await app.renderView('customers', 'list')
    await app.renderView('customers', 'list')

    assert.deepEqual(order, ['first', 'second', 'first', 'second'])
    assert.equal(loads, 1)
  })

  test('a context value a middleware set reaches the resolver', async ({ assert }) => {
    const tenant: Middleware = async (ctx, next) => {
      Object.assign(ctx, { tenant: 'acme' })
      return next()
    }

    const { app, contexts } = makeApp([load(tenant)])
    await app.renderView('customers', 'list')

    assert.equal((contexts[0] as { tenant?: string }).tenant, 'acme')
  })

  test('a rejection short-circuits, whether the address exists or not', async ({ assert }) => {
    const gate: Middleware = (ctx) => ctx.error(401, 'E_UNAUTHENTICATED')
    const { app, contexts } = makeApp([load(gate)])

    const rejection = { kind: 'error', status: 401, code: 'E_UNAUTHENTICATED' }

    // The registered address and the missing one reject the same way, so a
    // caller cannot read which addresses exist ([[0109]]).
    assert.deepEqual(await app.renderView('customers', 'list'), rejection)
    assert.deepEqual(await app.renderView('ghosts', 'missing'), rejection)
    assert.lengthOf(contexts, 0)
  })

  test('a redirect reaches every producer, the lookup included', async ({ assert }) => {
    const login: Middleware = (ctx) => ctx.redirectTo({ resource: 'customers', view: 'list' })
    const { app } = makeApp([load(login)])

    const redirect = {
      kind: 'redirect',
      status: 302,
      target: { kind: 'view', resource: 'customers', view: 'list' },
    }

    assert.deepEqual(await app.renderView('customers', 'detail', ['42']), redirect)
    assert.deepEqual(await app.renderZone('customers', 'stats'), redirect)
    assert.deepEqual(await app.handleLookup('customers', 'picker', ''), redirect)
  })

  test('a middleware that awaits next without returning drops nothing', async ({ assert }) => {
    const timing: Middleware = async (_, next) => {
      await next()
    }

    const { app } = makeApp([load(timing)])
    const response = await app.renderView('customers', 'list')

    assert.equal(response.kind, 'success')
  })

  test('a middleware that stops the chain without a response throws', async ({ assert }) => {
    const stopper: Middleware = () => {}
    const { app } = makeApp([load(stopper)])

    await assert.rejects(
      () => app.renderView('customers', 'list'),
      'Middleware ended the request "customers/list" without a response.'
    )
  })

  test('the payload sits on the context before middleware run, validated for the handler', async ({
    assert,
  }) => {
    const seen: unknown[] = []
    const reader: Middleware = async (ctx, next) => {
      seen.push(ctx.data)
      return next()
    }

    const customers = defineResource('customers', [])
    customers
      .action(
        'create',
        stubSchema<{ name: string }>((value) => ({
          value: { name: String((value as { name: unknown }).name).toUpperCase() },
        }))
      )
      .use((ctx) => {
        seen.push(ctx.data)
      })

    const app = defineApp({
      middleware: [load(signIn), load(reader)],
      areas: {
        main: {
          label: 'Main',
          resources: { customers: async () => ({ default: customers }) },
          navigation: [],
        },
      },
    })

    await app.handleAction('customers', 'create', { name: 'ada' })

    // The middleware read the parsed body; the handler read what the schema
    // made of it ([[0109]]).
    assert.deepEqual(seen, [{ name: 'ada' }, { name: 'ADA' }])
  })

  test('the HTTP request reaches middleware on the context', async ({ assert }) => {
    const seen: string[] = []
    const tenant: Middleware = async (ctx, next) => {
      seen.push(ctx.http?.headers()['x-tenant'] ?? 'none')
      return next()
    }

    const { app } = makeApp([load(tenant)])
    const http = makeHttpRequest({ 'x-tenant': 'acme' })

    await app.renderView('customers', 'list', [], { http })
    await app.renderView('customers', 'list')

    assert.deepEqual(seen, ['acme', 'none'])
  })
})

test.group('Kernel | address', () => {
  /** A middleware that records the address flags of each request it sees. */
  function recordFlags(seen: { isMounted: boolean; isPublic: boolean }[]): Middleware {
    return async (ctx, next) => {
      seen.push({ isMounted: ctx.isMounted, isPublic: ctx.isPublic })
      return next()
    }
  }

  test('mark an address mounted only when a resolver answers it', async ({ assert }) => {
    const seen: { isMounted: boolean; isPublic: boolean }[] = []
    const { app } = makeApp([load(recordFlags(seen))])

    await app.renderView('customers', 'list')
    await app.renderView('ghosts', 'list')
    await app.renderView('customers', 'missing')
    await app.renderView('customers', 'detail')

    assert.deepEqual(
      seen.map((flags) => flags.isMounted),
      [true, false, false, false]
    )
  })

  test('read the public flag from the definition, a zone included', async ({ assert }) => {
    const seen: { isMounted: boolean; isPublic: boolean }[] = []
    const { app } = makeApp([load(recordFlags(seen))])

    await app.renderView('customers', 'list')
    await app.renderView('customers', 'overview')
    await app.renderZone('customers', 'stats')
    await app.handleAction('customers', 'create', { name: 'Ada' })
    await app.handleLookup('customers', 'picker', '')
    await app.handleLookup('customers', 'byCountry', '', ['CA'])

    assert.deepEqual(
      seen.map((flags) => flags.isPublic),
      [false, true, true, true, false, true]
    )
  })

  test('an address that is not mounted is not public', async ({ assert }) => {
    const seen: { isMounted: boolean; isPublic: boolean }[] = []
    const { app } = makeApp([load(recordFlags(seen))])

    // The public byCountry lookup, addressed with the wrong arity.
    await app.handleLookup('customers', 'byCountry', '')

    assert.deepEqual(seen, [{ isMounted: false, isPublic: false }])
  })

  test('fill the param values before middleware runs', async ({ assert }) => {
    const seen: unknown[] = []
    const reader: Middleware = async (ctx, next) => {
      seen.push(ctx.paramValues)
      return next()
    }

    const { app } = makeApp([load(reader)])
    await app.renderView('customers', 'detail', ['42'])

    assert.deepEqual(seen, [{ id: '42' }])
  })

  test('a middleware answers an address that is not mounted', async ({ assert }) => {
    const responder: Middleware = async (ctx, next) => {
      if (!ctx.isMounted && ctx.kind === 'action') {
        return ctx.notify('Served by middleware.')
      }
      return next()
    }

    const { app } = makeApp([load(responder)])

    assert.deepEqual(await app.handleAction('ghosts', 'missing', {}), {
      kind: 'success',
      status: 200,
      notifications: [{ text: 'Served by middleware.' }],
    })
    assert.deepEqual(await app.handleAction('customers', 'missing', {}), {
      kind: 'success',
      status: 200,
      notifications: [{ text: 'Served by middleware.' }],
    })
  })
})

test.group('Kernel | auth gate', () => {
  const rejection = { kind: 'error', status: 401, code: 'E_UNAUTHENTICATED' }

  test('reject a private address without a user, for every request kind', async ({ assert }) => {
    const { app, contexts } = makeApp([], { signedIn: false })

    assert.deepEqual(await app.renderView('customers', 'list'), rejection)
    assert.deepEqual(await app.handleLookup('customers', 'picker', ''), rejection)
    assert.lengthOf(contexts, 0)
  })

  test('redirect an HTTP request to the login page, except a lookup', async ({ assert }) => {
    const { app } = makeApp([], { signedIn: false })
    const http = makeHttpRequest()
    const toLogin = {
      kind: 'redirect',
      status: 302,
      target: { kind: 'view', resource: 'auth', view: 'login' },
    }

    assert.deepEqual(await app.renderView('customers', 'list', [], { http }), toLogin)
    assert.deepEqual(await app.renderView('customers', 'detail', ['42'], { http }), toLogin)
    assert.deepEqual(await app.handleLookup('customers', 'picker', '', [], { http }), rejection)
  })

  test('serve a public address without a user', async ({ assert }) => {
    const { app } = makeApp([], { signedIn: false })

    const responses = await Promise.all([
      app.renderView('customers', 'overview'),
      app.renderZone('customers', 'stats'),
      app.handleAction('customers', 'create', { name: 'Ada' }),
      app.handleLookup('customers', 'byCountry', '', ['CA']),
    ])

    assert.deepEqual(
      responses.map((response) => response.status),
      [200, 200, 200, 200]
    )
  })

  test('answer an address that is not mounted with 404, before the user check', async ({
    assert,
  }) => {
    const { app } = makeApp([], { signedIn: false })

    assert.deepEqual(await app.renderView('ghosts', 'list'), {
      kind: 'error',
      status: 404,
      code: 'E_RESOURCE_NOT_FOUND',
    })
    assert.deepEqual(await app.renderView('customers', 'missing'), {
      kind: 'error',
      status: 404,
      code: 'E_VIEW_NOT_FOUND',
    })
  })

  test('convert ctx.ensureIsLoggedIn() in a middleware to the 401 response', async ({ assert }) => {
    // A middleware that answers every action itself must check the user.
    const responder: Middleware = async (ctx, next) => {
      if (ctx.kind !== 'action') {
        return next()
      }
      ctx.ensureIsLoggedIn()
      return ctx.notify('Served by middleware.')
    }

    const { app } = makeApp([load(responder)], { signedIn: false })
    const signedIn = makeApp([load(responder)]).app

    assert.deepEqual(await app.handleAction('ghosts', 'missing', {}), rejection)
    assert.deepEqual(await signedIn.handleAction('ghosts', 'missing', {}), {
      kind: 'success',
      status: 200,
      notifications: [{ text: 'Served by middleware.' }],
    })
  })
})

test.group('Kernel | view and lookup responses from the context', () => {
  /** A zone a middleware's view embeds, defined on a resource the app never registered. */
  const noticeZone = defineResource('auth', [])
    .zone('notice')
    .use(() => callout('Signed out.'))

  /**
   * A middleware that serves every request at the unmounted `auth` resource
   * ([[0206]]): a log-in view that embeds a `notice` zone, and a lookup.
   */
  const authPages: Middleware = async (ctx, next) => {
    if (ctx.isMounted) {
      return next()
    }
    if (ctx.kind === 'lookup') {
      return ctx
        .lookup()
        .setFields([fields.text('id')])
        .withData([{ id: '1' }])
    }

    return ctx
      .view()
      .setTitle('Log in')
      .setContent([callout('Welcome back.'), embed(noticeZone)])
  }

  const notice = {
    kind: 'zone',
    id: 'auth_notice',
    resource: 'auth',
    name: 'notice',
    slots: { content: [{ kind: 'callout', text: 'Signed out.' }] },
  }

  test('a middleware serves a view with ctx.view()', async ({ assert }) => {
    const { app } = makeApp([load(authPages)])

    assert.deepEqual(await app.renderView('auth', 'login'), {
      kind: 'success',
      status: 200,
      node: {
        kind: 'view',
        resource: 'auth',
        name: 'login',
        title: 'Log in',
        slots: { content: [{ kind: 'callout', text: 'Welcome back.' }, notice] },
      },
    })
  })

  test('a middleware cannot answer a zone request with a view builder', async ({ assert }) => {
    // A middleware cannot answer a zone request with a zone ([[0208]]), so
    // `ctx.view()` refuses the request kind.
    const { app } = makeApp([load(authPages)])

    await assert.rejects(() => app.renderZone('auth', 'notice'), E_WRONG_REQUEST_KIND)
  })

  test('a middleware serves a lookup with ctx.lookup()', async ({ assert }) => {
    const { app } = makeApp([load(authPages)])

    assert.deepEqual(await app.handleLookup('auth', 'countries', ''), {
      kind: 'success',
      status: 200,
      node: {
        kind: 'lookup',
        fields: [{ kind: 'text', name: 'id', label: '' }],
        data: [{ id: '1' }],
      },
    })
  })

  test('ctx.view() and ctx.lookup() throw for another request kind', async ({ assert }) => {
    const wrongView: Middleware = (ctx) => ctx.view()
    const wrongLookup: Middleware = (ctx) => ctx.lookup()

    await assert.rejects(
      () => makeApp([load(wrongView)]).app.handleAction('customers', 'create', {}),
      'Cannot use ctx.view() for the request kind "action".'
    )
    await assert.rejects(
      () => makeApp([load(wrongLookup)]).app.renderView('customers', 'list'),
      'Cannot use ctx.lookup() for the request kind "view".'
    )
  })
})

test.group('Kernel | HTTP request', () => {
  test('the resolver sees the HTTP request, and a non-HTTP request has none', async ({
    assert,
  }) => {
    const { app, contexts } = makeApp()
    const http = makeHttpRequest()

    await app.renderView('customers', 'list', [], { http })
    await app.renderView('customers', 'list')

    assert.strictEqual(contexts[0]!.http, http)
    assert.isUndefined(contexts[1]!.http)
  })

  test('read the mode from the X-Backlit-Mode header', async ({ assert }) => {
    const { app, contexts } = makeApp()

    await app.renderView('customers', 'list', [], {
      http: makeHttpRequest({ 'x-backlit-mode': 'drawer' }),
    })
    await app.renderView('customers', 'list', [], {
      http: makeHttpRequest({ 'x-backlit-mode': 'sidebar' }),
    })
    await app.renderView('customers', 'list')

    assert.deepEqual(
      contexts.map((ctx) => ctx.mode),
      ['drawer', 'page', 'page']
    )
  })
})
