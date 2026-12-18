import { setupWorker } from 'msw/browser'
import { test as testBase } from 'vitest'

const worker = setupWorker()
let startPromise: Promise<unknown> | undefined

export const test = testBase.extend<{ worker: typeof worker }>({
  worker: [
    // oxlint-disable-next-line no-empty-pattern -- Vitest requires the first parameter of a fixture function to be an object destructuring pattern.
    async ({}, use) => {
      startPromise ??= worker.start({ quiet: true })
      await startPromise
      await use(worker)
      worker.resetHandlers()
    },
    { auto: true },
  ],
})
