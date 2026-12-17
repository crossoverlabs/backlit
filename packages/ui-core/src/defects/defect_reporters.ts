/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/** A problem in the data or setup that the client can report without stopping. */
export interface Defect {
  /** What went wrong, written by the code that found it. */
  message: string
}

/** The app can log each defect, collect it or throw an error. */
export type DefectReporter = (defect: Defect) => void

/**
 * Warn once per distinct message. Each reporter tracks its own messages
 * so repeated checks, such as validation on each keystroke, stay quiet.
 */
export function createDefectReporter(): DefectReporter {
  const reportedMessages = new Set<string>()
  return ({ message }) => {
    if (reportedMessages.has(message)) {
      return
    }
    reportedMessages.add(message)
    console.warn(`[backlit] ${message}`)
  }
}
