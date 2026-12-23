/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { InvalidArgumentsException } from '@poppinss/exception'
import { test } from '@japa/runner'

import { EmbedId } from '../src/main.ts'

test.group('EmbedId | validation', () => {
  test('return true from isValid for valid embed ID "{value}"')
    .with([
      { value: 'a' },
      { value: 'left' },
      { value: 'Right_Panel-2' },
      { value: '0123456789' },
      { value: 'totals_2026-Q4' },
    ])
    .run(({ assert }, { value }) => {
      assert.isTrue(EmbedId.isValid(value))
    })

  test('preserve valid embed ID "{value}" verbatim in constructor')
    .with([
      { value: 'a' },
      { value: 'left' },
      { value: 'Right_Panel-2' },
      { value: '0123456789' },
      { value: 'totals_2026-Q4' },
    ])
    .run(({ assert }, { value }) => {
      const embedId = new EmbedId(value)

      assert.equal(embedId.toString(), value)
    })

  test('return false from isValid for invalid embed ID ({label})')
    .with([
      { label: 'empty string', value: '' },
      { label: 'whitespace', value: 'left panel' },
      { label: 'dot', value: 'invoices.totals' },
      { label: 'slash', value: 'invoices/totals' },
      { label: 'opening bracket', value: 'left[0]' },
      { label: 'colon', value: 'panel:1' },
      { label: 'non-ASCII character', value: 'café' },
    ])
    .run(({ assert }, { value }) => {
      assert.isFalse(EmbedId.isValid(value))
    })

  test('throw InvalidArgumentsException from constructor for invalid embed ID ({label})')
    .with([
      { label: 'empty string', value: '' },
      { label: 'whitespace', value: 'left panel' },
      { label: 'dot', value: 'invoices.totals' },
      { label: 'slash', value: 'invoices/totals' },
      { label: 'opening bracket', value: 'left[0]' },
      { label: 'colon', value: 'panel:1' },
      { label: 'non-ASCII character', value: 'café' },
    ])
    .run(({ assert }, { value }) => {
      assert.throws(
        () => new EmbedId(value),
        InvalidArgumentsException,
        `Invalid embed ID "${value}". Use only letters, numbers, hyphens and underscores`
      )
    })

  test('return false from isValid for non-string runtime value ({label})')
    .with([
      { label: 'null', value: null },
      { label: 'undefined', value: undefined },
      { label: 'number', value: 42 },
      { label: 'boolean', value: true },
      { label: 'object', value: {} },
    ])
    .run(({ assert }, { value }) => {
      assert.isFalse(EmbedId.isValid(value as unknown as string))
    })

  test('throw InvalidArgumentsException from constructor for non-string runtime value ({label})')
    .with([
      { label: 'null', value: null },
      { label: 'undefined', value: undefined },
      { label: 'number', value: 42 },
      { label: 'boolean', value: true },
      { label: 'object', value: {} },
    ])
    .run(({ assert }, { value }) => {
      assert.throws(
        () => new EmbedId(value as unknown as string),
        InvalidArgumentsException,
        `Invalid embed ID "${String(value)}". Use only letters, numbers, hyphens and underscores`
      )
    })
})

test.group('EmbedId | fromAddress', () => {
  test('derive a deterministic 8-character base36 hash for a top-level address', ({ assert }) => {
    const first = EmbedId.fromAddress({ resource: 'invoices', zone: 'totals', args: ['42'] })
    const second = EmbedId.fromAddress({ resource: 'invoices', zone: 'totals', args: ['42'] })

    assert.match(first.toString(), /^[a-z0-9]{8}$/)
    assert.equal(first.toString(), 'pumbcy20')
    assert.equal(first.toString(), second.toString())
  })

  test('pad base36 hashes shorter than 8 characters with leading zeros', ({ assert }) => {
    const embedId = EmbedId.fromAddress({
      resource: 'invoices',
      zone: 'totals',
      args: ['a', 'b'],
    })

    assert.equal(embedId.toString(), '0aij460v')
  })

  test('treat omitted args and empty args identically for a top-level address', ({ assert }) => {
    const omitted = EmbedId.fromAddress({ resource: 'invoices', zone: 'totals' })
    const empty = EmbedId.fromAddress({ resource: 'invoices', zone: 'totals', args: [] })

    assert.equal(omitted.toString(), empty.toString())
  })

  test('produce distinct hashes when resource, zone or args differ', ({ assert }) => {
    const base = EmbedId.fromAddress({ resource: 'invoices', zone: 'totals', args: ['1'] })
    const otherResource = EmbedId.fromAddress({ resource: 'orders', zone: 'totals', args: ['1'] })
    const otherZone = EmbedId.fromAddress({ resource: 'invoices', zone: 'payments', args: ['1'] })
    const otherArg = EmbedId.fromAddress({ resource: 'invoices', zone: 'totals', args: ['2'] })
    const noArgs = EmbedId.fromAddress({ resource: 'invoices', zone: 'totals' })

    const unique = new Set([
      base.toString(),
      otherResource.toString(),
      otherZone.toString(),
      otherArg.toString(),
      noArgs.toString(),
    ])
    assert.equal(unique.size, 5)
  })

  test('preserve delimiter boundaries across resource, zone and args', ({ assert }) => {
    const slashInResource = EmbedId.fromAddress({ resource: 'a/b', zone: 'c' })
    const slashInZone = EmbedId.fromAddress({ resource: 'a', zone: 'b/c' })
    const commaInSingleArg = EmbedId.fromAddress({
      resource: 'invoices',
      zone: 'totals',
      args: ['a,b'],
    })
    const twoSeparateArgs = EmbedId.fromAddress({
      resource: 'invoices',
      zone: 'totals',
      args: ['a', 'b'],
    })
    const joinedDigitsLeft = EmbedId.fromAddress({
      resource: 'invoices',
      zone: 'totals',
      args: ['1', '23'],
    })
    const joinedDigitsRight = EmbedId.fromAddress({
      resource: 'invoices',
      zone: 'totals',
      args: ['12', '3'],
    })

    assert.notEqual(slashInResource.toString(), slashInZone.toString())
    assert.notEqual(commaInSingleArg.toString(), twoSeparateArgs.toString())
    assert.notEqual(joinedDigitsLeft.toString(), joinedDigitsRight.toString())
  })

  test('hash unicode address arguments deterministically into an 8-character base36 ID', ({
    assert,
  }) => {
    const first = EmbedId.fromAddress({ resource: 'invoices', zone: 'totals', args: ['café-€'] })
    const second = EmbedId.fromAddress({ resource: 'invoices', zone: 'totals', args: ['café-€'] })
    const ascii = EmbedId.fromAddress({ resource: 'invoices', zone: 'totals', args: ['cafe-E'] })

    assert.match(first.toString(), /^[a-z0-9]{8}$/)
    assert.equal(first.toString(), second.toString())
    assert.notEqual(first.toString(), ascii.toString())
  })
})

test.group('EmbedId | child derivation', () => {
  test('derive a deterministic 8-character base36 hash for a nested zone address', ({ assert }) => {
    const parent = new EmbedId('summary')
    const address = { resource: 'invoices', zone: 'lines', args: ['42'] }

    const first = parent.childFromAddress(address)
    const second = parent.childFromAddress(address)
    const topLevel = EmbedId.fromAddress(address)

    assert.match(first.toString(), /^[a-z0-9]{8}$/)
    assert.equal(first.toString(), '4zfbtfs7')
    assert.equal(first.toString(), second.toString())
    assert.notEqual(first.toString(), topLevel.toString())
  })

  test('treat omitted args and empty args identically for a nested zone address', ({ assert }) => {
    const parent = new EmbedId('summary')

    const omitted = parent.childFromAddress({ resource: 'invoices', zone: 'lines' })
    const empty = parent.childFromAddress({ resource: 'invoices', zone: 'lines', args: [] })

    assert.equal(omitted.toString(), empty.toString())
  })

  test('derive distinct hashes for the same child address under different parents', ({
    assert,
  }) => {
    const address = { resource: 'invoices', zone: 'lines', args: ['42'] }

    const underLeft = new EmbedId('left').childFromAddress(address)
    const underRight = new EmbedId('right').childFromAddress(address)

    assert.notEqual(underLeft.toString(), underRight.toString())
  })

  test('derive a deterministic 8-character base36 hash for a nested explicit key', ({ assert }) => {
    const parent = new EmbedId('summary')

    const first = parent.childFromKey('left')
    const second = parent.childFromKey('left')
    const sibling = parent.childFromKey('right')
    const otherParent = new EmbedId('detail').childFromKey('left')

    assert.match(first.toString(), /^[a-z0-9]{8}$/)
    assert.equal(first.toString(), 'gmay8dhl')
    assert.equal(first.toString(), second.toString())
    assert.notEqual(first.toString(), 'left')
    assert.notEqual(first.toString(), sibling.toString())
    assert.notEqual(first.toString(), otherParent.toString())
  })

  test('keep nested explicit keys distinct from nested zone addresses', ({ assert }) => {
    const parent = new EmbedId('summary')

    const fromKey = parent.childFromKey('invoices')
    const fromAddress = parent.childFromAddress({ resource: 'invoices', zone: 'totals' })

    assert.notEqual(fromKey.toString(), fromAddress.toString())
  })

  test('throw InvalidArgumentsException when childFromKey receives an invalid key ({label})')
    .with([
      { label: 'empty string', key: '' },
      { label: 'whitespace', key: 'bad key' },
      { label: 'slash', key: 'a/b' },
      { label: 'bracket', key: 'a[0]' },
      { label: 'number', key: 42 as unknown as string },
    ])
    .run(({ assert }, { key }) => {
      const parent = new EmbedId('summary')

      assert.throws(
        () => parent.childFromKey(key),
        InvalidArgumentsException,
        `Invalid embed ID "${String(key)}". Use only letters, numbers, hyphens and underscores`
      )
    })

  test('keep multi-level nested embed IDs flat at 8 characters', ({ assert }) => {
    const root = EmbedId.fromAddress({ resource: 'invoices', zone: 'overview', args: ['42'] })
    const levelTwo = root.childFromKey('panel')
    const levelThree = levelTwo.childFromAddress({
      resource: 'invoices',
      zone: 'payments',
      args: ['42'],
    })
    const levelFour = levelThree.childFromKey('summary')

    assert.match(levelTwo.toString(), /^[a-z0-9]{8}$/)
    assert.match(levelThree.toString(), /^[a-z0-9]{8}$/)
    assert.match(levelFour.toString(), /^[a-z0-9]{8}$/)
    assert.equal(
      new Set([root.toString(), levelTwo.toString(), levelThree.toString(), levelFour.toString()])
        .size,
      4
    )
  })
})

test.group('EmbedId | comparison and serialization', () => {
  test('compare against another EmbedId or string with equals', ({ assert }) => {
    const embedId = new EmbedId('totals')

    assert.isTrue(embedId.equals(new EmbedId('totals')))
    assert.isTrue(embedId.equals('totals'))
    assert.isFalse(embedId.equals(new EmbedId('payments')))
    assert.isFalse(embedId.equals('payments'))
  })

  test('serialize to its string value via toJSON and JSON.stringify', ({ assert }) => {
    const embedId = new EmbedId('totals')

    assert.equal(embedId.toJSON(), 'totals')
    assert.equal(JSON.stringify({ id: embedId }), '{"id":"totals"}')
  })
})
