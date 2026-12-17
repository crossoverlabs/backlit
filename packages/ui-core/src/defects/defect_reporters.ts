/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/** A problem in the data that the client received. The client continues, and reports it. */
export interface Defect {
  /** What went wrong, written by the code that found it. */
  message: string
}

/** Receives each defect. The app decides where it goes. */
export type DefectReporter = (defect: Defect) => void

/**
 * Creates a reporter that writes each defect to `console.warn`, once for each
 * message. Code that runs on every change, such as a form condition, would
 * otherwise print the same defect on every keystroke. Each reporter remembers
 * only its own messages.
 */
export function createDefectReporter(): DefectReporter {
  const reported = new Set<string>()
  return ({ message }) => {
    if (reported.has(message)) {
      return
    }
    reported.add(message)
    console.warn(`[backlit] ${message}`)
  }
}
