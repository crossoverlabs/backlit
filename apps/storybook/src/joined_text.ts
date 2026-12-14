/**
 * A text matcher of Testing Library for text that spans child elements, such
 * as the tooltip of a bar. It matches the innermost element whose text is
 * `text`.
 */
export function joinedText(text: string) {
  return (_content: string, element: Element | null): boolean =>
    element?.textContent === text &&
    Array.from(element.children).every((child) => child.textContent !== text)
}
