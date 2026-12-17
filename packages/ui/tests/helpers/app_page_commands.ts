import type { Page } from 'playwright'
import type { BrowserCommand } from 'vitest/node'

/**
 * The commands that drive a page of an app in a tab of its own, as a person
 * does. A test in the frame of Vitest cannot press the Back button of the
 * browser or leave its page, so these commands do it in the other tab.
 * `tests/helpers/app_page.ts` gives them to a test.
 */

/** The page of an app that each session of the tests opened. */
const appPages = new Map<string, Page>()

function getSessionPage(sessionId: string): Page {
  const page = appPages.get(sessionId)
  if (page === undefined) {
    throw new Error('Open the page of the app with appPage.open first')
  }
  return page
}

/** Opens `path` of the server of the tests in a new tab, such as `/tests/fixtures/tanstack_app.html#/`. */
const openAppPage: BrowserCommand<[path: string]> = async (context, path) => {
  const origin = new URL(context.page.url()).origin
  const page = await context.context.newPage()
  appPages.set(context.sessionId, page)
  await page.goto(`${origin}${path}`)
}

const clickInAppPage: BrowserCommand<[role: 'link' | 'button' | 'checkbox', name: string]> = async (
  context,
  role,
  name
) => {
  await getSessionPage(context.sessionId).getByRole(role, { name, exact: true }).click()
}

const goBackInAppPage: BrowserCommand = async (context) => {
  await getSessionPage(context.sessionId).goBack({ waitUntil: 'commit' })
}

const goForwardInAppPage: BrowserCommand = async (context) => {
  await getSessionPage(context.sessionId).goForward({ waitUntil: 'commit' })
}

/** True when the page shows the text `text`, with no other text in its element. */
const appPageShowsText: BrowserCommand<[text: string]> = async (context, text) => {
  return getSessionPage(context.sessionId).getByText(text, { exact: true }).isVisible()
}

/** True when the page shows an element with the role `role` and the name `name`. */
const appPageShowsRole: BrowserCommand<[role: 'alertdialog', name: string]> = async (
  context,
  role,
  name
) => {
  return getSessionPage(context.sessionId).getByRole(role, { name, exact: true }).isVisible()
}

/**
 * Goes to a page outside the app. It gives the type of the dialog that the
 * browser shows, such as `beforeunload`, or `none` when the browser leaves
 * with no dialog. It dismisses the dialog, so the person stays.
 */
const attemptToLeaveAppPage: BrowserCommand = async (context) => {
  const page = getSessionPage(context.sessionId)
  const dialogTypePromise = new Promise<string>((resolve) => {
    page.once('dialog', (dialog) => {
      resolve(dialog.type())
      void dialog.dismiss()
    })
  })
  const navigationSettledPromise = page.goto('about:blank').then(
    () => 'none',
    () => 'none'
  )
  return Promise.race([dialogTypePromise, navigationSettledPromise])
}

const closeAppPage: BrowserCommand = async (context) => {
  await appPages.get(context.sessionId)?.close()
  appPages.delete(context.sessionId)
}

export const appPageCommands = {
  openAppPage,
  clickInAppPage,
  goBackInAppPage,
  goForwardInAppPage,
  appPageShowsText,
  appPageShowsRole,
  attemptToLeaveAppPage,
  closeAppPage,
}
