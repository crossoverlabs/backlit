import { onTestFinished } from 'vitest'

/**
 * Replaces `navigator.clipboard` for one test with a clipboard that keeps
 * each written text in the returned array. `navigator.clipboard` is a getter
 * of the prototype of `navigator`, so the helper adds an own property in its
 * place, and deletes it when the test finishes to bring back the real one.
 */
export function captureClipboardWrites() {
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
