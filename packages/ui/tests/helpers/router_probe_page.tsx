import { page } from 'vitest/browser'

/** The location that `RouterProbe` shows, such as `/invoices`. */
export function locationTextLocator(path: string) {
  return page.getByText(path, { exact: true })
}

/** The dialog of the leave warning of `RouterProbe`. */
export function leaveWarningLocator() {
  return page.getByRole('alertdialog', { name: 'Leave this page?' })
}
