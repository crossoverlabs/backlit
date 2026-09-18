/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * App-wide presentation settings the shell reads. Every field is optional: a
 * shell falls back to its own defaults for anything the app does not set.
 */
export type AppPreferences = {
  title?: string
  /** The URL of the app's logo, served by the host. */
  logo?: string
  /**
   * The URL of the logo for the dark colour mode. The shell draws the logo as
   * an image, so the colours of the page cannot change it. An app whose logo
   * has dark parts gives a second file. Without it, the shell draws `logo` in
   * the two modes.
   */
  logoDark?: string
  /**
   * What the logo is. A `mark` stands beside the title, and it is what the
   * collapsed sidebar shows. A `wordmark` carries the name in the image, so
   * the title is not drawn beside it and stands as the text of the image.
   *
   * The default is `mark`.
   */
  logoVariant?: 'mark' | 'wordmark'
  /**
   * How tall the logo is drawn, in pixels. Logos differ: one wordmark holds
   * its letters edge to edge, and another holds them inside its own margin, so
   * one height cannot suit every file. A mark stays square at this height.
   *
   * The default is 32. A row that is not tall enough for the value grows to
   * hold it.
   */
  logoHeight?: number
}

/**
 * One entry in an area's navigation. It carries the identity of the view it
 * points at — a resource and a view within it, one without params ([[0094]]) —
 * never a URL or a route, so a host builds the destination with its own
 * conventions.
 */
export type NavigationEntry = {
  label: string
  resource: string
  view: string
  /**
   * An icon name for the entry — semantic ("users", "bookings"), not a
   * component. The client resolves it through its icon registry ([[0052]]); an
   * absent or unknown name renders no icon.
   */
  icon?: string
}

/**
 * A group of navigation entries with a label above them. A group has no icon,
 * because a shell draws its label as text. A group cannot contain a group.
 */
export type NavigationGroup = {
  label: string
  items: NavigationEntry[]
}

/**
 * One item in an area's navigation: an entry, or a group of entries. An item
 * with `items` is a group, and an item with `resource` is an entry. The entries
 * that are outside a group draw as one group with no label, at their position
 * in the list.
 */
export type NavigationItem = NavigationEntry | NavigationGroup

/**
 * One area of the app: a named region with its own resources and its own
 * navigation. An area is the unit a shell swaps between — a primary admin and
 * a settings area are two areas, not two apps.
 *
 * `resources` is the names registered under the area, not what they hold: it is
 * what lets a shell answer "which area is this address in" for any resource,
 * including one that appears in no navigation. Membership is total because a
 * resource is registered *into* an area, so the answer is a lookup and never a
 * guess.
 *
 * `label` is the text a person reads for the area ([[0185]]). The key of the
 * area identifies it and is not shown.
 */
export type ManifestArea = {
  label: string
  /**
   * An icon name for the area, resolved through the icon registry the same
   * way as the icon of a navigation entry ([[0052]]). The brand menu draws it.
   */
  icon?: string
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
 * What the client boots from: everything a renderer needs to come up before it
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
