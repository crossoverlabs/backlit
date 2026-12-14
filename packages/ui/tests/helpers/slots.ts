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
