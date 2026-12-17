import { expect, test } from 'vitest'
import { render } from 'vitest-browser-react'

import { E_MISSING_DEFECTS_PROVIDER } from '../src/main.ts'
import { collectDefects, DefectProbe } from './helpers/defects.tsx'

test('reports an unchanged message only once across consecutive renders', async () => {
  const { defects, Provider } = collectDefects()
  const { rerender } = await render(<DefectProbe message="a measurement has no unit" />, {
    wrapper: Provider,
  })

  await rerender(<DefectProbe message="a measurement has no unit" />)
  await rerender(<DefectProbe message="a measurement has no unit" />)

  expect(defects).toEqual([{ message: 'a measurement has no unit' }])
})

test('reports a different message on the next render', async () => {
  const { defects, Provider } = collectDefects()
  const { rerender } = await render(<DefectProbe message="a measurement has no unit" />, {
    wrapper: Provider,
  })

  await rerender(<DefectProbe message="money has no currency code" />)

  expect(defects).toEqual([
    { message: 'a measurement has no unit' },
    { message: 'money has no currency code' },
  ])
})

test('reports nothing for undefined', async () => {
  const { defects, Provider } = collectDefects()
  const { rerender } = await render(<DefectProbe message={undefined} />, { wrapper: Provider })

  await rerender(<DefectProbe message={undefined} />)

  expect(defects).toEqual([])
})

test('throws outside a provider', async () => {
  const rendering = render(<DefectProbe message="a measurement has no unit" />)

  await expect(rendering).rejects.toThrow(E_MISSING_DEFECTS_PROVIDER)
  await expect(rendering).rejects.toMatchObject({
    code: 'E_MISSING_DEFECTS_PROVIDER',
    name: 'E_MISSING_DEFECTS_PROVIDER',
  })
})
