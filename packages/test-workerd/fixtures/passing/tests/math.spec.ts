import { test } from '@japa/runner'

test('adds two numbers', ({ assert }) => {
  assert.equal(1 + 1, 2)
})

test('reads the pathname from a URL', ({ assert }) => {
  assert.equal(new URL('https://usebacklit.com/docs').pathname, '/docs')
})
