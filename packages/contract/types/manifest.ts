/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * App-wide presentation settings the shell needs to render its frame. Every
 * field is optional: a shell falls back to its own defaults for anything the
 * app does not set.
 */
export type AppPreferences = {
  title?: string
  logo?: string
  colors?: Record<string, string>
}

/**
 * One entry in the navigation menu. It carries the identity of the view it
 * points at — a resource and a view within it — never a URL or a route, so a
 * host builds the destination with its own conventions.
 */
export type NavigationItem = {
  label: string
  resource: string
  view: string
  /**
   * An icon token for the entry — a semantic name ("users", "bookings"), not a
   * component. The client resolves it through its icon registry ([[0052]]); an
   * absent or unknown token renders no icon.
   */
  icon?: string
}

/**
 * One area of the app: a named region with its own resources and its own menu.
 * An area is the unit a shell swaps between — a primary admin and a settings
 * area are two areas, not two apps.
 *
 * `resources` is the names registered under the area, not what they hold: it is
 * what lets a shell answer "which area is this address in" for any resource,
 * including one that appears in no menu. Membership is total because a resource
 * is registered *into* an area, so the answer is a lookup and never a guess.
 */
export type ManifestArea = {
  resources: string[]
  navigation: NavigationItem[]
}

/**
 * One extension the server has installed, as it identifies itself.
 *
 * It carries an identity and nothing about what the extension contains. The
 * client uses it to notice that the two sides disagree about which extensions
 * are installed at all, which is the only disagreement the server is in a
 * position to describe: it knows the extensions it was handed, and it has no
 * record of the block kinds they can emit.
 *
 * The version is optional and is compared as a plain string. Two sides that
 * report different versions are reported as differing, with both values, and no
 * meaning is read into which is higher.
 */
export type ManifestExtension = {
  name: string
  version?: string
}

/**
 * The app-shell boot payload: what a renderer needs to come up before it
 * requests any view. It is not a catalog of resources or views; what a resource
 * holds is discovered when one of its views is requested.
 *
 * The current user is part of this payload but is not modelled yet: it is
 * resolved per request from the host's auth, whose shape is not yet designed.
 * It joins here when the delivery layer wires authentication.
 */
export type Manifest = {
  preferences: AppPreferences
  areas: Record<string, ManifestArea>
  /**
   * The extensions installed on the server. Always present: an app with none
   * reports an empty list, which is an answer rather than an absence.
   */
  extensions: ManifestExtension[]
}
