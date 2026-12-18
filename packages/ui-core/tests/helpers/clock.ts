import { vi } from 'vitest'

/**
 * Moves the fake clock by `milliseconds`, then yields one task of the browser
 * on the real clock, so that React renders what a timer at the end of
 * `milliseconds` changed before the test checks the page. The move of `0`
 * yields with the native `setTimeout` before it ticks.
 */
export async function moveClock(milliseconds: number): Promise<void> {
  await vi.advanceTimersByTimeAsync(milliseconds)
  await vi.advanceTimersByTimeAsync(0)
}
