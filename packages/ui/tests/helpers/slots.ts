/**
 * Gives the element with `data-slot="<slot>"`, for a part of a component that
 * has no role and no text, such as the dot of an indicator. The test passes it
 * to `page.elementLocator`. It throws when no element has the slot.
 */
export function elementBySlot(slot: string): Element {
  // beacon-allow ui-design-tests: a part with no role and no text has only its `data-slot` to find it by, and `data-slot` is its stable name (docs/packages.md)
  // oxlint-disable-next-line backlit/no-dom-queries -- a part with no role and no text has only its `data-slot` to find it by
  const element = document.querySelector(`[data-slot="${slot}"]`)
  if (element === null) {
    throw new Error(`No element has data-slot="${slot}"`)
  }
  return element
}

/**
 * Gives every element inside `document` with `data-slot="<slot>"`, for parts
 * with no ARIA role and no visible text (such as aria-hidden skeleton bars or
 * verifying absent non-role brand spans).
 */
export function elementsBySlot(slot: string): Element[] {
  // beacon-allow ui-design-tests: parts with no ARIA role and no visible text (aria-hidden skeleton bars and absent brand spans) have only their stable `data-slot` attribute to count them by
  // oxlint-disable-next-line backlit/no-dom-queries -- parts with no ARIA role or visible text have only their stable `data-slot` attribute
  return Array.from(document.querySelectorAll(`[data-slot="${slot}"]`))
}

/**
 * Gives the zone element with `data-zone-id="<id>"`, for asserting its own
 * `data-state`, `aria-busy`, or `display: contents`. Throws when absent.
 */
export function elementByZoneId(id: string): Element {
  // beacon-allow ui-design-tests: a zone has `display: contents` and no ARIA role, so `data-zone-id` is the stable attribute that identifies it
  // oxlint-disable-next-line backlit/no-dom-queries -- a zone has no ARIA role, so `data-zone-id` is the only way to locate it
  const element = document.querySelector(`[data-slot="zone"][data-zone-id="${id}"]`)
  if (element === null) {
    throw new Error(`No zone has data-zone-id="${id}"`)
  }
  return element
}
