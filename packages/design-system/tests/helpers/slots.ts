/**
 * Gives the element with `data-slot="<slot>"`, or `null` when absent. Used
 * when a test proves that an optional wrapper slot is not rendered.
 */
export function queryElementBySlot(slot: string): Element | null {
  // beacon-allow ui-design-tests: an optional wrapper slot with no role and no text has only its `data-slot` to check for its absence (docs/packages.md)
  // oxlint-disable-next-line backlit/no-dom-queries -- an optional wrapper slot with no role and no text has only its `data-slot` to check for its absence
  return document.querySelector(`[data-slot="${slot}"]`)
}

/**
 * Gives the element with `data-slot="<slot>"`, for a part of a component that
 * has no role and no text, such as the dot of an indicator. The test passes it
 * to `page.elementLocator`. It throws when no element has the slot.
 */
export function elementBySlot(slot: string): Element {
  const element = queryElementBySlot(slot)
  if (element === null) {
    throw new Error(`No element has data-slot="${slot}"`)
  }
  return element
}
