import { onTestFinished } from 'vitest'

/**
 * Replace the browser clipboard and return a list of strings passed to writeText.
 * Deleting the temporary property restores the browser’s getter after the test.
 */
export function captureClipboardWrites(): string[] {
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

/**
 * Replace the browser clipboard with one that rejects writes with a
 * `NotAllowedError` `DOMException`, then restore the browser's getter after
 * the test.
 */
export function refuseClipboardWrites(): void {
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {
      writeText: () =>
        Promise.reject(new DOMException('Write permission denied.', 'NotAllowedError')),
    },
  })
  onTestFinished(() => {
    Reflect.deleteProperty(navigator, 'clipboard')
  })
}
