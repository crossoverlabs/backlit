/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { Tone } from '@usebacklit/protocol'
import { Indicator, TextValue } from '@usebacklit/design-system'

/**
 * Align the colored dot with the first line of text. Allow wrapping and preserve
 * line breaks. Default to the neutral tone.
 */
export function TextIndicatorParagraph({
  text,
  tone,
}: {
  text: string
  tone?: Tone | undefined
}): React.ReactElement {
  return (
    <Indicator tone={tone}>
      <TextValue lines="full">{text}</TextValue>
    </Indicator>
  )
}
