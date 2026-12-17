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
 * A text after a dot of its tone. The dot stays at the start of the first
 * line, and the text wraps and keeps its line breaks. With no tone, the
 * indicator draws as `neutral`.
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
