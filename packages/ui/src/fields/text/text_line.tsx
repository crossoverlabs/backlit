/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

/** A text on one line with an ellipsis. The full text stays in the DOM. */
export function TextLine({ text }: { text: string }): React.ReactElement {
  return <span className="block truncate">{text}</span>
}
