/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { BooleanRemapper } from './boolean.ts'
import { TextRemapper } from './text.ts'
import { NumberRemapper } from './number.ts'
import type { FieldRemapperMap } from '../types/main.ts'

const boolean = new BooleanRemapper()
const text = new TextRemapper()
const number = new NumberRemapper()

/**
 * The remappers that Backlit gives, for each built-in role and kind, with the
 * default variant of the kind in the role. Each key is present, so an app that
 * changes a conversion can handle its own stored values and hand each other
 * value to the built-in remapper.
 */
export const builtinRemappers: {
  summary: Pick<FieldRemapperMap<'summary'>, 'boolean' | 'text' | 'number'>
  detail: Pick<FieldRemapperMap<'detail'>, 'boolean' | 'text' | 'number'>
  input: Pick<FieldRemapperMap<'input'>, 'boolean' | 'text' | 'number'>
} = {
  summary: {
    boolean: {
      remap: (value, field, record, _parent, report) =>
        boolean.remapShown(value, field, record, report),
      defaultVariant: 'check',
    },
    text: {
      remap: (value, field, record, _parent, report) =>
        text.remapShown(value, field, record, report),
      defaultVariant: 'plain',
    },
    number: {
      remap: (value, field, record, _parent, report) =>
        number.remapShown(value, field, record, report),
      defaultVariant: 'plain',
    },
  },
  detail: {
    boolean: {
      remap: (value, field, record, _parent, report) =>
        boolean.remapShown(value, field, record, report),
      defaultVariant: 'check',
    },
    text: {
      remap: (value, field, record, _parent, report) =>
        text.remapShown(value, field, record, report),
      defaultVariant: 'plain',
    },
    number: {
      remap: (value, field, record, _parent, report) =>
        number.remapShown(value, field, record, report),
      defaultVariant: 'plain',
    },
  },
  input: {
    boolean: {
      remap: (value, _field, _record, _parent, report) => boolean.read(value, report),
      defaultVariant: 'checkbox',
    },
    text: {
      remap: (value, _field, _record, _parent, report) => text.read(value, report),
      defaultVariant: 'input',
    },
    number: {
      remap: (value, _field, _record, _parent, report) => number.read(value, report),
      defaultVariant: 'input',
    },
  },
}
