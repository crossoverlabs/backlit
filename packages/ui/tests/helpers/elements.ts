/**
 * The first child element of an element, for a part that no locator reaches,
 * such as the dot of an indicator or the fill of a meter. It gives `null` when
 * the element has no child, so `expect.element` fails on it.
 */
export function firstChildOf(element: Element | null): HTMLElement | null {
  const child = element?.firstElementChild
  return child instanceof HTMLElement ? child : null
}
