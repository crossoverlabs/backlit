/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ActionPresentation, TargetPresentation } from '@backlit/contract'

/**
 * What a control says about its own weight and colour ([[0183]]). A visit
 * carries `primary` and no intent, and an action carries both.
 */
type ControlPresentation = Pick<TargetPresentation, 'primary'> & ActionPresentation

/**
 * The button weight and colour for one control ([[0183]]). The intent picks
 * the colour and `primary` picks the weight, so the two resolve to one variant
 * of the design system.
 *
 * It is here rather than beside the block that needed it first, because every
 * place that draws a control reads the same pair: a block action bar, a visit
 * drawn as a link, a form's submit control, a dialog footer and a row's
 * overflow menu.
 */
export function buttonVariantFor(
  control: ControlPresentation
): 'default' | 'outline' | 'destructive' | 'destructive-outline' {
  if (control.intent === 'destructive') {
    return control.primary === true ? 'destructive' : 'destructive-outline'
  }

  return control.primary === true ? 'default' : 'outline'
}

/**
 * The menu entry colour for one action ([[0183]]).
 *
 * A menu entry has one weight, so `primary` is not read here: an overflow menu
 * holds a destructive action that is coloured but never filled. The intent
 * still applies, which is what keeps a delete entry red.
 */
export function menuItemVariantFor(control: ControlPresentation): 'default' | 'destructive' {
  return control.intent === 'destructive' ? 'destructive' : 'default'
}
