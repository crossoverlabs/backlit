import { onTestFinished } from 'vitest'
import { commands } from 'vitest/browser'

declare module 'vitest/browser' {
  interface BrowserCommands {
    openAppPage: (path: string) => Promise<void>
    clickInAppPage: (role: 'link' | 'button' | 'checkbox', name: string) => Promise<void>
    goBackInAppPage: () => Promise<void>
    goForwardInAppPage: () => Promise<void>
    appPageShowsText: (text: string) => Promise<boolean>
    appPageShowsRole: (role: 'alertdialog', name: string) => Promise<boolean>
    attemptToLeaveAppPage: () => Promise<string>
    closeAppPage: () => Promise<void>
  }
}

/**
 * A page of an app in a tab of its own, where a person presses the Back and
 * the Forward buttons of the browser, or leaves for a page outside the app.
 * `tests/helpers/app_page_commands.ts` drives it. The tab closes when the
 * test finishes.
 */
export const appPage = {
  async open(path: string): Promise<void> {
    onTestFinished(() => commands.closeAppPage())
    await commands.openAppPage(path)
  },
  click(role: 'link' | 'button' | 'checkbox', name: string): Promise<void> {
    return commands.clickInAppPage(role, name)
  },
  pressBack(): Promise<void> {
    return commands.goBackInAppPage()
  },
  pressForward(): Promise<void> {
    return commands.goForwardInAppPage()
  },
  showsText(text: string): Promise<boolean> {
    return commands.appPageShowsText(text)
  },
  showsDialog(name: string): Promise<boolean> {
    return commands.appPageShowsRole('alertdialog', name)
  },
  /** Gives the type of the dialog of the browser, such as `beforeunload`, or `none`. */
  attemptToLeave(): Promise<string> {
    return commands.attemptToLeaveAppPage()
  },
}
