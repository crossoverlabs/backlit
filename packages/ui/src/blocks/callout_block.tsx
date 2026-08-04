/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import { Alert, AlertDescription, AlertTitle } from '@backlit/design-system'
import type { CalloutNode, Tone } from '@backlit/contract'

import { useBacklit } from '../context.ts'

/**
 * Maps the seriousness a callout declares to the alert style that shows it. A
 * callout declaring none reads as neutral information.
 */
const TONE_VARIANT = {
  neutral: 'default',
  info: 'info',
  success: 'success',
  warning: 'warning',
  danger: 'error',
} as const satisfies Record<Tone, string>

/**
 * Renders a `callout` node: a short message sitting with the thing it is about.
 *
 * Icons are named by the server and looked up in the icon registry; a name that
 * is not there draws no icon instead of failing.
 *
 * It draws its own tinted surface rather than taking one from a panel, because a
 * message that did not stand out from what surrounds it would not be read. The
 * space around that surface is its own too, so a callout sitting under a panel's
 * heading is not pressed against it.
 */
export function CalloutBlock({ node }: { node: CalloutNode }): React.ReactElement {
  const { icons } = useBacklit()
  const Icon = node.icon ? icons[node.icon] : undefined

  return (
    <div className="p-4">
      <Alert variant={TONE_VARIANT[node.tone ?? 'neutral']}>
        {Icon ? <Icon className="size-4" /> : null}
        {node.title ? <AlertTitle>{node.title}</AlertTitle> : null}
        <AlertDescription>{node.text}</AlertDescription>
      </Alert>
    </div>
  )
}
