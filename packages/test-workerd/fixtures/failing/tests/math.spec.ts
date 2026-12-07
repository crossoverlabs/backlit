import { test } from '@japa/runner'

test('adds two numbers', ({ assert }) => {
  assert.equal(1 + 1, 2)
})

test('fails on purpose', ({ assert }) => {
  assert.equal(1 + 1, 3)
})
