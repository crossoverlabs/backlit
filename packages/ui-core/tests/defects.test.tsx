import { expect, test } from 'vitest'
import { renderHook } from 'vitest-browser-react'

import { E_MISSING_DEFECTS_PROVIDER, useDefect } from '../src/main.ts'
import { collectDefects } from './helpers/defects.tsx'

test('reports a message once, however often the component renders', async () => {
  const { defects, Provider } = collectDefects()
  const { rerender } = await renderHook(
    (message?: string) => {
      useDefect(message)
    },
    { initialProps: 'a measurement has no unit', wrapper: Provider }
  )

  await rerender('a measurement has no unit')
  await rerender('a measurement has no unit')

  expect(defects).toEqual([{ message: 'a measurement has no unit' }])
})

test('reports a new message again', async () => {
  const { defects, Provider } = collectDefects()
  const { rerender } = await renderHook(
    (message?: string) => {
      useDefect(message)
    },
    { initialProps: 'a measurement has no unit', wrapper: Provider }
  )

  await rerender('money has no currency code')

  expect(defects).toEqual([
    { message: 'a measurement has no unit' },
    { message: 'money has no currency code' },
  ])
})

test('reports nothing for undefined', async () => {
  const { defects, Provider } = collectDefects()
  const { rerender } = await renderHook(
    (message?: string) => {
      useDefect(message)
    },
    { initialProps: undefined, wrapper: Provider }
  )

  await rerender(undefined)

  expect(defects).toEqual([])
})

test('throws outside a provider', async () => {
  await expect(
    renderHook(() => {
      useDefect('a measurement has no unit')
    })
  ).rejects.toThrow(E_MISSING_DEFECTS_PROVIDER)
})
