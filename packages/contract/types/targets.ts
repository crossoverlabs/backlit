/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/** A view target for a field link. */
export type LinkTarget = {
  kind: 'link'
  resource: string
  view: string
  argsKeys: string[]
}

/** A lookup target for a field input. */
export type LookupTarget = {
  kind: 'lookup'
  resource: string
  name: string
  display: string[]
  pick: string
  fill?: Record<string, string>
}

/** An action target for a form submission. */
export type ActionTarget = {
  resource: string
  action: string
  args?: string[]
}

/** A redirect target for a Backlit view or an external URL. */
export type RedirectTarget =
  { kind: 'view'; resource: string; view: string; args?: string[] } | { kind: 'url'; url: string }
