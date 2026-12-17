import { expect, test } from 'vitest'

import { createDefectReporter } from '../src/main.ts'
import { captureWarnings } from './helpers/console.ts'

test('warns once for each message', () => {
  const warnings = captureWarnings()
  const report = createDefectReporter()
  report({
    message:
      'condition "gt" on "estimate" expected two numbers or two strings, got a number and a string',
  })
  report({
    message:
      'condition "gt" on "estimate" expected two numbers or two strings, got a number and a string',
  })
  report({
    message:
      'condition "lt" on "estimate" expected two numbers or two strings, got a number and a string',
  })
  expect(warnings).toEqual([
    [
      '[backlit] condition "gt" on "estimate" expected two numbers or two strings, got a number and a string',
    ],
    [
      '[backlit] condition "lt" on "estimate" expected two numbers or two strings, got a number and a string',
    ],
  ])
})

test('each reporter remembers only its own messages', () => {
  const warnings = captureWarnings()
  const defect = {
    message:
      'condition "gt" on "estimate" expected two numbers or two strings, got a number and a string',
  }
  createDefectReporter()(defect)
  createDefectReporter()(defect)
  expect(warnings).toEqual([
    [
      '[backlit] condition "gt" on "estimate" expected two numbers or two strings, got a number and a string',
    ],
    [
      '[backlit] condition "gt" on "estimate" expected two numbers or two strings, got a number and a string',
    ],
  ])
})
