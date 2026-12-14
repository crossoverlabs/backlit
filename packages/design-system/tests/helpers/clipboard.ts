import { onTestFinished } from 'vitest'

/**
 * Puts a clipboard that keeps each written text in memory in place of the
 * clipboard of the browser, and gives the list of texts. `navigator.clipboard`
 * is a getter of the prototype of `navigator`, so the own property hides it,
 * and its removal brings the real clipboard back.
 */
export function fakeClipboard(): string[] {
  const written: string[] = []
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {
      writeText: (text: string) => {
        written.push(text)
        return Promise.resolve()
      },
    },
  })
  onTestFinished(() => {
    Reflect.deleteProperty(navigator, 'clipboard')
  })
  return written
}

/**
 * Removes the clipboard, as a browser does on a page that is not secure, such
 * as a page over `http` that is not `localhost`. The getter lives on the
 * prototype of `navigator`, so `'clipboard' in navigator` is false only when
 * the prototype loses it. The test puts it back with `Object.defineProperty`.
 */
export function removeClipboard(): void {
  const descriptor = Object.getOwnPropertyDescriptor(Navigator.prototype, 'clipboard')
  if (descriptor === undefined) {
    return
  }
  Reflect.deleteProperty(Navigator.prototype, 'clipboard')
  onTestFinished(() => {
    Object.defineProperty(Navigator.prototype, 'clipboard', descriptor)
  })
}
