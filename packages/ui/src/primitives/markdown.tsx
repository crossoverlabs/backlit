/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { Markdown } from '@backlit/design-system'

/**
 * The built-in Markdown renderer ([[0165]]): the provider's `markdown` entry
 * when neither an extension nor the host supplied one. It draws through the
 * design system's markdown component, which renders no raw HTML.
 */
export function BuiltinMarkdown({ source }: { source: string }): React.ReactElement {
  return <Markdown>{source}</Markdown>
}
