/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { useBacklit } from '../context.ts'

/** Uses the resolved Markdown display when no custom editor preview is registered. */
export function MarkdownPreviewBlock({ source }: { source: string }) {
  const { blocks } = useBacklit()
  const Markdown = blocks.markdown
  return Markdown ? <Markdown source={source} /> : null
}
