import { createHmac, timingSafeEqual } from 'node:crypto'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

/** The values that an unsubscribe token holds. */
export type UnsubscribeTokenPayload = {
  subscriberId: string
  newsletterId: string
}

/**
 * Signs and verifies unsubscribe tokens. A token is the two IDs and an HMAC of
 * them. There is no token table, and a token does not expire.
 */
export class UnsubscribeTokenService {
  #secret: string

  constructor(secret: string) {
    this.#secret = secret
  }

  #mac(payload: string) {
    return createHmac('sha256', this.#secret).update(payload).digest()
  }

  /** Returns a token that is safe to put in a URL path. */
  sign({ subscriberId, newsletterId }: UnsubscribeTokenPayload) {
    const payload = Buffer.from(`${subscriberId}.${newsletterId}`).toString('base64url')
    return `${payload}.${this.#mac(payload).toString('base64url')}`
  }

  /** Returns the payload, or null when the token is not valid. */
  verify(token: string): UnsubscribeTokenPayload | null {
    const [payload, signature, ...rest] = token.split('.')
    if (!payload || !signature || rest.length > 0) return null

    const expected = this.#mac(payload)
    const received = Buffer.from(signature, 'base64url')
    if (received.length !== expected.length || !timingSafeEqual(received, expected)) return null

    const [subscriberId, newsletterId, ...extra] = Buffer.from(payload, 'base64url')
      .toString()
      .split('.')
    if (!subscriberId || !newsletterId || extra.length > 0) return null
    if (!UUID.test(subscriberId) || !UUID.test(newsletterId)) return null

    return { subscriberId, newsletterId }
  }
}
