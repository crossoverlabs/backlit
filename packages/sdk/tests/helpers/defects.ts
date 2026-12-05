import type { ReportDefect } from '../../src/main.ts'

/** A defect reporter that keeps each reason it receives in `reasons`. */
export function collectDefects() {
  const reasons: string[] = []
  const report: ReportDefect = (reason) => {
    reasons.push(reason)
    return undefined
  }
  return { report, reasons }
}
