/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  ManifestArea,
  ManifestExtension,
  NavigationEntry,
  NavigationItem,
  CurrencyFormatValue,
  ProgressFormatValue,
  TextIndicatorValue,
  ImageAltValue,
} from '@backlit/contract'

import type { BacklitClientExtension, SelectedOption } from './types.ts'

/**
 * The navigation of an area as runs of entries, in the order of the list. A
 * group of the navigation is one run with its label. The entries between two
 * groups are one run with no label, so that a shell draws them together.
 */
export function getNavigationRuns(
  navigation: NavigationItem[]
): { label?: string; items: NavigationEntry[] }[] {
  const runs: { label?: string; items: NavigationEntry[] }[] = []
  let open: NavigationEntry[] | undefined

  for (const item of navigation) {
    if ('items' in item) {
      runs.push({ label: item.label, items: item.items })
      open = undefined
      continue
    }

    if (open === undefined) {
      open = []
      runs.push({ items: open })
    }
    open.push(item)
  }

  return runs
}

/**
 * The address of an area: the first entry of its navigation ([[0185]]), which
 * can be in a group. A navigation view has no parameters ([[0094]]), so the
 * entry is a complete address. An area with no entry has no address.
 */
export function getAreaAddress(area: ManifestArea): { resource: string; view: string } | undefined {
  const entry = getNavigationRuns(area.navigation).flatMap((run) => run.items)[0]
  return entry && { resource: entry.resource, view: entry.view }
}

/**
 * Where the back row of an area goes, and the label of that place ([[0185]]).
 * It is the main area, which is the first authored area ([[0066]]).
 *
 * The answer is `undefined` for the main area, for an area the app did not
 * declare, and when the main area has no address. The sidebar draws the brand
 * row in those cases.
 */
export function getAreaBack(
  areas: Record<string, ManifestArea> | undefined,
  area: string | undefined
): { label: string; address: { resource: string; view: string } } | undefined {
  const [mainKey] = Object.keys(areas ?? {})
  const main = mainKey === undefined ? undefined : areas?.[mainKey]
  if (!main || area === undefined || area === mainKey || !areas?.[area]) {
    return undefined
  }

  const address = getAreaAddress(main)
  return address && { label: main.label, address }
}

/**
 * The record without the named keys.
 *
 * A key is dropped by destructuring it into a binding that is never read,
 * and the lint rules refuse that binding whatever it is named. This does the
 * same work with nothing left over, and it names what it does at the place
 * it is called.
 */
export function omitKeys<Value extends object, Key extends keyof Value>(
  record: Value,
  ...keys: Key[]
): Omit<Value, Key> {
  const dropped = new Set<PropertyKey>(keys)
  const kept = Object.entries(record).filter(([key]) => !dropped.has(key))

  return Object.fromEntries(kept) as Omit<Value, Key>
}

/**
 * Whether a value is a selected option — the `{ value, label }` pair the wire
 * reserves for a looked-up input's initial ([[0099]]). Exactly the two keys,
 * so an author's own object value is never mistaken for one. The form block
 * uses it to collapse pairs into form state; the picker uses it to read the
 * pair back — one guard so the two can never disagree.
 */
export function isSelectedOption(value: unknown): value is SelectedOption {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.keys(value).length === 2 &&
    'value' in value &&
    'label' in value
  )
}

/** Whether a number value carries its per-record currency code ([[0166]]). */
export function isCurrencyFormatValue(value: unknown): value is CurrencyFormatValue {
  if (
    typeof value !== 'object' ||
    value === null ||
    Array.isArray(value) ||
    !('value' in value) ||
    !('currency' in value)
  ) {
    return false
  }

  return typeof value.value === 'number' && typeof value.currency === 'string'
}

/** Whether a number value carries its per-record total ([[0166]]). */
export function isProgressFormatValue(value: unknown): value is ProgressFormatValue {
  if (
    typeof value !== 'object' ||
    value === null ||
    Array.isArray(value) ||
    !('value' in value) ||
    !('max' in value)
  ) {
    return false
  }

  return typeof value.value === 'number' && typeof value.max === 'number'
}

/**
 * The number inside a number value, whatever rides beside it: the plain
 * number, or the amount of a per-record currency, or the count of a
 * per-record progress ([[0166]]).
 */
export function numberOf(value: unknown): unknown {
  return isCurrencyFormatValue(value) || isProgressFormatValue(value) ? value.value : value
}

/** Whether an image value carries its per-record alternative text ([[0202]]). */
export function isImageAltValue(value: unknown): value is ImageAltValue {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false
  }

  const candidate = value as Record<string, unknown>
  return typeof candidate.value === 'string' && typeof candidate.alt === 'string'
}

/** Whether a text value carries its per-record tone or colour ([[0200]]). */
export function isTextIndicatorValue(value: unknown): value is TextIndicatorValue {
  if (typeof value !== 'object' || value === null || Array.isArray(value) || !('value' in value)) {
    return false
  }

  return typeof value.value === 'string' && ('tone' in value || 'color' in value)
}

/**
 * The hue a value hashes to, from one to the size of the indicator palette
 * ([[0200]]). The hash is djb2, so the same string gives the same hue on
 * every render, every page and every record.
 */
export function indicatorHueOf(value: string, hues: number): number {
  let hash = 5381
  for (let index = 0; index < value.length; index++) {
    hash = ((hash << 5) + hash + value.charCodeAt(index)) | 0
  }

  return (Math.abs(hash) % hues) + 1
}

/** The disagreements already reported, so each one is printed once. */
const reported = new Set<string>()

/**
 * Warns about each extension the two sides do not agree on.
 *
 * An extension is installed twice, once on each side, and nothing checks that
 * both were done: the two halves are built as separate programs, so the only
 * moment they can be compared is when the client has the server's list in front
 * of it. That moment is boot, before anything has been drawn.
 *
 * Only identity is compared, because identity is all the server can describe. It
 * knows which extensions it was handed; it holds no record of the kinds they can
 * emit, so it cannot say whether the client is able to draw them.
 *
 * Versions are compared as plain strings, and only when both sides give one.
 * Both are printed and neither is called newer, since a rule about which is
 * would be one more thing to get wrong.
 *
 * Each disagreement is printed once. This runs while a component renders, so
 * without that it would print again on every re-render.
 */
export function reportExtensionParity(
  client: BacklitClientExtension[],
  server: ManifestExtension[] | undefined
): void {
  if (!server) {
    return
  }

  const onClient = new Map(client.map((extension) => [extension.name, extension.version]))
  const onServer = new Map(server.map((extension) => [extension.name, extension.version]))

  const warnOnce = (key: string, message: string) => {
    if (reported.has(key)) {
      return
    }
    reported.add(key)
    console.warn(message)
  }

  for (const [name, serverVersion] of onServer) {
    if (!onClient.has(name)) {
      warnOnce(
        `server-only:${name}`,
        `[backlit] the server has extension "${name}" installed, this client does not. ` +
          `Whatever it contributes will render as a fallback. Add it to <BacklitApp extensions={[…]} />.`
      )
      continue
    }

    const clientVersion = onClient.get(name)
    if (
      serverVersion !== undefined &&
      clientVersion !== undefined &&
      serverVersion !== clientVersion
    ) {
      warnOnce(
        `version:${name}`,
        `[backlit] extension "${name}" differs between the two sides: the server has ` +
          `${serverVersion}, this client has ${clientVersion}.`
      )
    }
  }

  for (const name of onClient.keys()) {
    if (!onServer.has(name)) {
      warnOnce(
        `client-only:${name}`,
        `[backlit] this client has extension "${name}" installed, the server does not. ` +
          `The first view using its builders will fail. Add it to defineApp({ extensions: [...] }).`
      )
    }
  }
}
