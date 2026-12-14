import { onTestFinished } from 'vitest'

/**
 * Replaces `console.warn` for one test with a function that keeps each
 * message in an array, and gives the array. The real `console.warn` comes
 * back when the test finishes.
 */
export function captureWarnings(): unknown[] {
  const warnings: unknown[] = []
  const warn = console.warn
  console.warn = (message: unknown) => {
    warnings.push(message)
  }
  onTestFinished(() => {
    console.warn = warn
  })
  return warnings
}
