/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { ViewPage } from './view_page.tsx'

/**
 * The default page for a row view — a view about one row, addressed as
 * `resource/view/:id` ([[0093]]).
 *
 * The row is passed in rather than read from the URL, the same as the resource
 * and the view: the route that matched already holds all three, and where the
 * id sits in an address is the application's business, not this page's.
 *
 * It is required here, which is the point of this being its own component. A
 * row view resolved without a row is an address that does not exist, and the
 * server answers it as one — so a page that could be rendered without an id
 * would only be able to show that failure.
 */
export function BacklitRowPage({
  resource,
  view,
  rowId,
}: {
  resource: string
  view: string
  rowId: string
}) {
  return <ViewPage resource={resource} rowId={rowId} view={view} />
}
