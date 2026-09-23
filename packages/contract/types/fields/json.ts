/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Prettify } from '@poppinss/types'

import type { FieldBase } from './base.ts'
import type { GetFieldRoleOptionsFor } from './roles.ts'

/**
 * A value JSON can hold. It types what a record gives a JSON field: an object
 * as `jsonb` gives it, or the JSON text as a string column gives it. It is not
 * the wire value, which is always the text.
 */
export type JsonValue =
  string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue }

/**
 * A value of structured data with no fixed shape: metadata, settings, a
 * webhook payload ([[0201]]). The wire value is the JSON text in every role.
 * The renderer parses it to lay it out and draws the text as it is when it
 * does not parse. The action schema parses what a form submits.
 */
export type JsonField = Prettify<
  FieldBase &
    GetFieldRoleOptionsFor<'json'> & {
      kind: 'json'
    }
>
