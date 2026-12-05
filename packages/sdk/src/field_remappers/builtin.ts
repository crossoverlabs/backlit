/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { BooleanRemapper } from './boolean.ts'
import type { FieldRemapperMap } from '../types/main.ts'

const boolean = new BooleanRemapper()

/**
 * The remappers that Backlit gives, for each built-in role and kind. Each key
 * is present, so an app that changes a conversion can handle its own stored
 * values and hand each other value to the built-in remapper.
 */
export const builtinRemappers = {
  summary: {
    boolean: (value, field, record, _parent, report) =>
      boolean.remapShown(value, field, record, report),
  },
  detail: {
    boolean: (value, field, record, _parent, report) =>
      boolean.remapShown(value, field, record, report),
  },
  input: {
    boolean: (value, _field, _record, _parent, report) => boolean.read(value, report),
  },
} satisfies { [Role in 'summary' | 'detail' | 'input']: Partial<FieldRemapperMap<Role>> }
