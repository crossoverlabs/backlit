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
 * The default page for a collection view — a list, a dashboard, anything
 * addressed as `resource/view` and about no row in particular.
 *
 * An application renders this from its own route for a resource and a view.
 * Which view to show is passed in rather than read from the URL, because the
 * route that matched already knows — which is also what keeps URLs entirely the
 * application's business. This page never sees a path.
 *
 * A view addressed by a row is `BacklitRowPage` ([[0093]]). They are two
 * components rather than one taking an optional id, because a route knows which
 * of the two it matched and the name is worth saying out loud.
 */
export function BacklitCollectionPage({ resource, view }: { resource: string; view: string }) {
  return <ViewPage resource={resource} view={view} />
}
