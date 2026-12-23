/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { RuntimeException } from '@poppinss/exception'
import { test } from '@japa/runner'

import packageJson from '../package.json' with { type: 'json' }
import { ContextFactory } from '../src/factories/main.ts'
import {
  BacklitException,
  NotFoundException,
  UnauthorizedException,
  ValidationException,
} from '../src/main.ts'

test.group('Errors | self-handled exceptions', () => {
  test('convert BacklitException, UnauthorizedException and NotFoundException to ErrorResponse', ({
    assert,
  }) => {
    const ctx = new ContextFactory().create()
    const fail = new BacklitException('Already paid', { status: 409 })
    const unauthorized = new UnauthorizedException('Sign in to see this view')
    const notFoundDefault = new NotFoundException()
    const notFoundCustom = new NotFoundException('Invoice not found')

    assert.deepEqual(fail.handle(fail, ctx), {
      backlit: packageJson.version,
      type: 'error',
      status: 409,
      message: 'Already paid',
    })
    assert.equal(fail.code, 'E_BACKLIT_ERROR')

    assert.deepEqual(unauthorized.handle(unauthorized, ctx), {
      backlit: packageJson.version,
      type: 'error',
      status: 401,
      message: 'Sign in to see this view',
    })
    assert.equal(unauthorized.code, 'E_UNAUTHORIZED')

    assert.deepEqual(notFoundDefault.handle(notFoundDefault, ctx), {
      backlit: packageJson.version,
      type: 'error',
      status: 404,
      message: 'Not found',
    })
    assert.deepEqual(notFoundCustom.handle(notFoundCustom, ctx), {
      backlit: packageJson.version,
      type: 'error',
      status: 404,
      message: 'Invoice not found',
    })
    assert.equal(notFoundDefault.code, 'E_NOT_FOUND')
  })

  test('convert ValidationException to a 422 ErrorResponse with fields', ({ assert }) => {
    const ctx = new ContextFactory().create()
    const error = new ValidationException({ email: ['Invalid email'] })

    assert.equal(error.status, 422)
    assert.equal(error.code, 'E_VALIDATION_FAILURE')
    assert.deepEqual(error.fields, { email: ['Invalid email'] })
    assert.deepEqual(error.handle(error, ctx), {
      backlit: packageJson.version,
      type: 'error',
      status: 422,
      fields: { email: ['Invalid email'] },
    })
  })

  test('detect self-handled errors with BacklitException.isSelfHandled', ({ assert }) => {
    assert.isTrue(BacklitException.isSelfHandled(new BacklitException('Bad request')))
    assert.isTrue(BacklitException.isSelfHandled(new NotFoundException()))
    assert.isTrue(BacklitException.isSelfHandled(new ValidationException({})))
    assert.isTrue(
      BacklitException.isSelfHandled({
        handle: () => ({ backlit: '0.4.0', type: 'error', status: 400, message: 'Custom' }),
      })
    )
    assert.isFalse(BacklitException.isSelfHandled(new RuntimeException('Bug')))
    assert.isFalse(BacklitException.isSelfHandled(null))
    assert.isFalse(BacklitException.isSelfHandled('boom'))
  })
})
