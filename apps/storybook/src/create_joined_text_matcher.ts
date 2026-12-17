/**
 * Match the innermost element with the requested text, even when the text
 * spans several child elements, as in a bar tooltip.
 */
export function createJoinedTextMatcher(text: string) {
  return (_content: string, element: Element | null): boolean =>
    element?.textContent === text &&
    Array.from(element.children).every((child) => child.textContent !== text)
}
