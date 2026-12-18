import type React from 'react'
import { expect, test } from 'vitest'
import { renderHook } from 'vitest-browser-react'

import {
  DefectsProvider,
  E_MISSING_DEFECTS_PROVIDER,
  useReportDefect,
  type Defect,
} from '../src/main.ts'

test('reports an unchanged message only once across consecutive renders', async () => {
  const defects: Defect[] = []
  const { rerender } = await renderHook(
    (props?: { message?: string | undefined }) => {
      useReportDefect(props?.message)
    },
    {
      initialProps: { message: 'a measurement has no unit' },
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <DefectsProvider
          reporter={(defect) => {
            defects.push(defect)
          }}
        >
          {children}
        </DefectsProvider>
      ),
    }
  )

  await rerender({ message: 'a measurement has no unit' })
  await rerender({ message: 'a measurement has no unit' })

  expect(defects).toEqual([{ message: 'a measurement has no unit' }])
})

test('reports a different message on the next render', async () => {
  const defects: Defect[] = []
  const { rerender } = await renderHook(
    (props?: { message?: string | undefined }) => {
      useReportDefect(props?.message)
    },
    {
      initialProps: { message: 'a measurement has no unit' },
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <DefectsProvider
          reporter={(defect) => {
            defects.push(defect)
          }}
        >
          {children}
        </DefectsProvider>
      ),
    }
  )

  await rerender({ message: 'money has no currency code' })

  expect(defects).toEqual([
    { message: 'a measurement has no unit' },
    { message: 'money has no currency code' },
  ])
})

test('reports nothing for undefined', async () => {
  const defects: Defect[] = []
  const { rerender } = await renderHook(
    (props?: { message?: string | undefined }) => {
      useReportDefect(props?.message)
    },
    {
      initialProps: { message: undefined },
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <DefectsProvider
          reporter={(defect) => {
            defects.push(defect)
          }}
        >
          {children}
        </DefectsProvider>
      ),
    }
  )

  await rerender({ message: undefined })

  expect(defects).toEqual([])
})

test('throws outside a provider', async () => {
  const rendering = renderHook(() => {
    useReportDefect('a measurement has no unit')
  })

  await expect(rendering).rejects.toThrow(E_MISSING_DEFECTS_PROVIDER)
  await expect(rendering).rejects.toMatchObject({
    code: 'E_MISSING_DEFECTS_PROVIDER',
    name: 'E_MISSING_DEFECTS_PROVIDER',
  })
})
