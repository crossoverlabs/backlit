/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { BooleanDetail } from './boolean/boolean_detail.tsx'
import { BooleanInput } from './boolean/boolean_input.tsx'
import { BooleanSummary } from './boolean/boolean_summary.tsx'
import { FallbackInput } from './fallback/fallback_input.tsx'
import { FallbackValue } from './fallback/fallback_value.tsx'
import { NumberDetail } from './number/number_detail.tsx'
import { NumberInput } from './number/number_input.tsx'
import { NumberSummary } from './number/number_summary.tsx'
import { TextDetail } from './text/text_detail.tsx'
import { TextInput } from './text/text_input.tsx'
import { TextSummary } from './text/text_summary.tsx'
import type { ComponentRegistry } from '../types.ts'

/** The built-in component of each kind and role, with the fallbacks. */
export const builtinComponents = {
  booleanSummary: BooleanSummary,
  booleanDetail: BooleanDetail,
  booleanInput: BooleanInput,
  textSummary: TextSummary,
  textDetail: TextDetail,
  textInput: TextInput,
  numberSummary: NumberSummary,
  numberDetail: NumberDetail,
  numberInput: NumberInput,
  fallbackValue: FallbackValue,
  fallbackInput: FallbackInput,
} satisfies ComponentRegistry
