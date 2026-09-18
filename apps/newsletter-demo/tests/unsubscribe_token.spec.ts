import assert from 'node:assert/strict'
import { createHmac, randomUUID } from 'node:crypto'
import { test } from 'node:test'

import { UnsubscribeTokenService } from '../src/services/unsubscribe_token.ts'

const secret = 'unsubscribe-token-spec-secret'
const service = new UnsubscribeTokenService(secret)

/** Signs any payload text with the secret of the spec. */
function signed(text: string) {
  const payload = Buffer.from(text).toString('base64url')
  const signature = createHmac('sha256', secret).update(payload).digest('base64url')
  return `${payload}.${signature}`
}

test('verifies a token that it signed', () => {
  const payload = { subscriberId: randomUUID(), newsletterId: randomUUID() }
  const token = service.sign(payload)

  assert.match(token, /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/)
  assert.deepEqual(service.verify(token), payload)
})

test('rejects a token with a changed payload', () => {
  const token = service.sign({ subscriberId: randomUUID(), newsletterId: randomUUID() })
  const signature = token.split('.')[1]
  const payload = Buffer.from(`${randomUUID()}.${randomUUID()}`).toString('base64url')

  assert.equal(service.verify(`${payload}.${signature}`), null)
})

test('rejects a token with a changed signature', () => {
  const token = service.sign({ subscriberId: randomUUID(), newsletterId: randomUUID() })
  const [payload, signature] = token.split('.') as [string, string]
  const changed = (signature.startsWith('A') ? 'B' : 'A') + signature.slice(1)

  assert.equal(service.verify(`${payload}.${changed}`), null)
  assert.equal(service.verify(`${payload}.${signature.slice(0, -2)}`), null)
})

test('rejects a token that a different secret signed', () => {
  const other = new UnsubscribeTokenService('a-different-secret')
  const token = other.sign({ subscriberId: randomUUID(), newsletterId: randomUUID() })

  assert.equal(service.verify(token), null)
})

test('rejects a signed payload that does not hold two UUIDs', () => {
  assert.equal(service.verify(signed(randomUUID())), null)
  assert.equal(service.verify(signed(`${randomUUID()}.not-a-uuid`)), null)
  assert.equal(service.verify(signed(`${randomUUID()}.${randomUUID()}.${randomUUID()}`)), null)
})

test('rejects input that is not a token', () => {
  for (const input of ['', '.', 'abc', 'abc.', '.abc', 'a.b.c']) {
    assert.equal(service.verify(input), null)
  }
})
