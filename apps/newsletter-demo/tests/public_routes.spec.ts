import assert from 'node:assert/strict'
import { test } from 'node:test'

import { publicRoutes } from '../src/public_routes.ts'

/** A subscriber row. The address has characters that a page must escape. */
const subscriber = {
  id: '6f0e6a0e-6f6b-4c58-9d0a-1f2b3c4d5e6f',
  email: 'a<b>@example.invalid',
  name: null,
  status: 'active' as const,
  source: 'form' as const,
  subscribedAt: new Date(),
  unsubscribedAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
}

/** The routes with services that use no database and send no email. */
function routes(options: { mailerFails?: boolean } = {}) {
  const subscribed: string[] = []
  const app = publicRoutes({
    subscriptions: {
      async subscribe(email) {
        subscribed.push(email)
        if (options.mailerFails) throw new Error('The mailer of the spec fails.')
      },
      findByUnsubscribeToken: async (token) => (token === 'valid' ? subscriber : null),
      unsubscribe: async (token) => token === 'valid',
    },
    verification: {
      confirm: async (token) => (token === 'valid' ? subscriber : null),
    },
  })
  return { app, subscribed }
}

function json(body: unknown) {
  return {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  }
}

test('accepts a JSON signup, trims the address, and answers with JSON', async () => {
  const { app, subscribed } = routes()

  const response = await app.request('/subscribe', json({ email: '  New@Example.invalid ' }))

  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), {
    message: 'Open the email that we sent you and confirm your subscription.',
  })
  assert.deepEqual(subscribed, ['New@Example.invalid'])
})

test('accepts the signup of an HTML form and answers with a page', async () => {
  const { app, subscribed } = routes()

  const response = await app.request('/subscribe', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: 'email=form%40example.invalid',
  })

  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-type') ?? '', /^text\/html/)
  assert.match(await response.text(), /<h1>Confirm your email address<\/h1>/)
  assert.deepEqual(subscribed, ['form@example.invalid'])
})

test('rejects a signup with no valid email, and calls no service', async () => {
  const { app, subscribed } = routes()

  for (const body of [{ email: 'nope' }, {}, 'not json']) {
    const response = await app.request('/subscribe', json(body))

    assert.equal(response.status, 422)
    assert.deepEqual(await response.json(), { message: 'Enter a valid email address.' })
  }
  assert.deepEqual(subscribed, [])
})

test('gives the same response when the email cannot go out', async (t) => {
  const { app } = routes({ mailerFails: true })
  // The route writes the error to the console. The spec keeps the output clean.
  t.mock.method(console, 'error', () => {})

  const response = await app.request('/subscribe', json({ email: 'new@example.invalid' }))

  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), {
    message: 'Open the email that we sent you and confirm your subscription.',
  })
})

test('confirms a subscription, and escapes the address in the page', async () => {
  const { app } = routes()

  const confirmed = await app.request('/confirm/valid')
  const rejected = await app.request('/confirm/other')

  assert.equal(confirmed.status, 200)
  assert.match(await confirmed.text(), /a&lt;b&gt;@example\.invalid now gets the newsletter\./)
  assert.equal(rejected.status, 404)
  assert.match(await rejected.text(), /<h1>This link does not work<\/h1>/)
})

test('shows the unsubscribe page with a POST form, and changes nothing', async () => {
  const { app } = routes()

  const shown = await app.request('/unsubscribe/valid')
  const rejected = await app.request('/unsubscribe/other')

  assert.equal(shown.status, 200)
  const html = await shown.text()
  assert.match(html, /Stop the newsletter for a&lt;b&gt;@example\.invalid\?/)
  assert.match(html, /<form method="post"><button type="submit">Unsubscribe<\/button><\/form>/)
  assert.equal(rejected.status, 404)
})

test('unsubscribes with a POST request, which the one-click header also uses', async () => {
  const { app } = routes()

  const done = await app.request('/unsubscribe/valid', { method: 'POST' })
  const rejected = await app.request('/unsubscribe/other', { method: 'POST' })

  assert.equal(done.status, 200)
  assert.match(await done.text(), /<h1>You are unsubscribed<\/h1>/)
  assert.equal(rejected.status, 404)
})
