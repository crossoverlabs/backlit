import { test } from '@japa/runner'

test('adds two numbers', ({ assert }) => {
  assert.equal(1 + 1, 2)
})

test('reads a Web API of each runtime', ({ assert }) => {
  assert.equal(new URL('https://usebacklit.com/docs').pathname, '/docs')
})
