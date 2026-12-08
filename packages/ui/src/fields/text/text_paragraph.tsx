/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

/** A text in full, which wraps and keeps its line breaks. */
export function TextParagraph({ text }: { text: string }): React.ReactElement {
  return <span className="whitespace-pre-line">{text}</span>
}
