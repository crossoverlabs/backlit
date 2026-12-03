import { test } from '@japa/runner'
import { mock } from 'jest-mock' // expect: no-restricted-imports
import { createRouter } from '../src/router/router.ts'

function helper() { // expect: backlit/test-file-top-level
  return createRouter()
}

test('finds a route', ({ assert }) => {
  try {
    createRouter()
  } catch {
    throw 'fine in tests'
  }
  assert.ok(helper)
  assert.ok(mock)
})

test.group('router', (group) => {
  group.each.setup(() => {})
})
