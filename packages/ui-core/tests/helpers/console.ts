import { onTestFinished } from 'vitest'

/**
 * Replaces `console.warn` with a function that keeps each message in memory,
 * and restores it when the test finishes. Returns one array of arguments
 * per call to `console.warn`.
 */
export function captureWarnings(): unknown[][] {
  const warnings: unknown[][] = []
  const warn = console.warn
  console.warn = (...args: unknown[]) => {
    warnings.push(args)
  }
  onTestFinished(() => {
    console.warn = warn
  })
  return warnings
}
