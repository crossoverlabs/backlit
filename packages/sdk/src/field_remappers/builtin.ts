/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { BooleanRemapper } from './boolean_remapper.ts'
import { TextRemapper } from './text_remapper.ts'
import { NumberRemapper } from './number_remapper.ts'
import type { FieldRemapperMap } from '../types/main.ts'

/**
 * Shared boolean remapper for the built-in roles.
 */
const booleanRemapper = new BooleanRemapper()

/**
 * Shared text remapper for the built-in roles.
 */
const textRemapper = new TextRemapper()

/**
 * Shared number remapper for the built-in roles.
 */
const numberRemapper = new NumberRemapper()

/**
 * Built-in remappers and default variants by role and field kind. Custom
 * remappers can handle application-specific values and delegate the rest to the
 * corresponding built-in remapper.
 */
export const builtinRemappers: {
  summary: Pick<FieldRemapperMap<'summary'>, 'boolean' | 'text' | 'number'>
  detail: Pick<FieldRemapperMap<'detail'>, 'boolean' | 'text' | 'number'>
  input: Pick<FieldRemapperMap<'input'>, 'boolean' | 'text' | 'number'>
} = {
  summary: {
    boolean: {
      remap: (value, field, record, _registry, report) =>
        booleanRemapper.remapForDisplay(value, field, record, report),
      defaultVariant: 'check',
    },
    text: {
      remap: (value, field, record, _registry, report) =>
        textRemapper.remapForDisplay(value, field, record, report),
      defaultVariant: 'plain',
    },
    number: {
      remap: (value, field, record, _registry, report) =>
        numberRemapper.remapForDisplay(value, field, record, report),
      defaultVariant: 'plain',
    },
  },
  detail: {
    boolean: {
      remap: (value, field, record, _registry, report) =>
        booleanRemapper.remapForDisplay(value, field, record, report),
      defaultVariant: 'check',
    },
    text: {
      remap: (value, field, record, _registry, report) =>
        textRemapper.remapForDisplay(value, field, record, report),
      defaultVariant: 'plain',
    },
    number: {
      remap: (value, field, record, _registry, report) =>
        numberRemapper.remapForDisplay(value, field, record, report),
      defaultVariant: 'plain',
    },
  },
  input: {
    boolean: {
      remap: (value, _field, _record, _registry, report) =>
        booleanRemapper.normalizeValue(value, report),
      defaultVariant: 'checkbox',
    },
    text: {
      remap: (value, _field, _record, _registry, report) =>
        textRemapper.normalizeValue(value, report),
      defaultVariant: 'input',
    },
    number: {
      remap: (value, _field, _record, _registry, report) =>
        numberRemapper.normalizeValue(value, report),
      defaultVariant: 'input',
    },
  },
}
