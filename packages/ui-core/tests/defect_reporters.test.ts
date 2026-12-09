import { expect, onTestFinished, test, vi } from 'vitest'
import { createDefectReporter } from '../src/main.ts'

test('warns once for each message', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  onTestFinished(() => warn.mockRestore())
  const report = createDefectReporter()
  report({ message: 'condition "gt" on "estimate" compared a number with a string' })
  report({ message: 'condition "gt" on "estimate" compared a number with a string' })
  report({ message: 'condition "lt" on "estimate" compared a number with a string' })
  expect(warn.mock.calls).toEqual([
    ['[backlit] condition "gt" on "estimate" compared a number with a string'],
    ['[backlit] condition "lt" on "estimate" compared a number with a string'],
  ])
})

test('each reporter remembers only its own messages', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  onTestFinished(() => warn.mockRestore())
  const defect = { message: 'condition "gt" on "estimate" compared a number with a string' }
  createDefectReporter()(defect)
  createDefectReporter()(defect)
  expect(warn).toHaveBeenCalledTimes(2)
})
