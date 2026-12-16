import { vi } from 'vitest'

/**
 * Moves the fake clock by `ms`, then yields one task of the browser on the
 * real clock, so that React renders what a timer at the end of `ms` changed
 * before the test checks the page. The move of `0` yields with the native
 * `setTimeout` before it ticks.
 */
export async function moveClock(ms: number): Promise<void> {
  await vi.advanceTimersByTimeAsync(ms)
  await vi.advanceTimersByTimeAsync(0)
}
