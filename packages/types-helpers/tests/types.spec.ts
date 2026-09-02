import { test } from '@japa/runner'

import type { ArrayElement, Get, IsAny, IsNever, LiteralToPrimitive, Paths } from '../types/main.ts'

interface Input {
  'account'?: {
    type: 'person' | 'company'
  } | null
  'lines': {
    quantity: number
  }[]
  'tuple': readonly [{ code: string }, { count: number }]
  'anything': any
  'invalid.key': string
}

interface DeepInput {
  one: {
    two: {
      three: {
        four: {
          five: {
            six: string
          }
        }
      }
    }
  }
}

test.group('Paths', () => {
  test('include object, array, and tuple paths', ({ expectTypeOf }) => {
    expectTypeOf<'account'>().toExtend<Paths<Input>>()
    expectTypeOf<'account.type'>().toExtend<Paths<Input>>()
    expectTypeOf<'lines'>().toExtend<Paths<Input>>()
    expectTypeOf<'lines.0.quantity'>().toExtend<Paths<Input>>()
    expectTypeOf<'tuple.0.code'>().toExtend<Paths<Input>>()
    expectTypeOf<'tuple.1.count'>().toExtend<Paths<Input>>()
  })

  test('reject invalid paths', ({ expectTypeOf }) => {
    expectTypeOf<'lines.quantity'>().not.toExtend<Paths<Input>>()
    expectTypeOf<'tuple.2'>().not.toExtend<Paths<Input>>()
    expectTypeOf<'invalid.key'>().not.toExtend<Paths<Input>>()
    expectTypeOf<'anything.value'>().not.toExtend<Paths<Input>>()
  })

  test('apply the maximum segment count', ({ expectTypeOf }) => {
    expectTypeOf<'one.two.three.four.five'>().toExtend<Paths<DeepInput, { maxSegments: 5 }>>()
    expectTypeOf<'one.two.three.four.five.six'>().not.toExtend<
      Paths<DeepInput, { maxSegments: 5 }>
    >()
    expectTypeOf<'one.two.three.four.five.six'>().toExtend<Paths<DeepInput, { maxSegments: 6 }>>()
  })

  test('apply a custom separator', ({ expectTypeOf }) => {
    type SlashPaths = Paths<Input, { maxSegments: 8; separator: '/' }>

    expectTypeOf<'account/type'>().toExtend<SlashPaths>()
    expectTypeOf<'lines/0/quantity'>().toExtend<SlashPaths>()
    expectTypeOf<'invalid.key'>().toExtend<SlashPaths>()
    expectTypeOf<'account.type'>().not.toExtend<SlashPaths>()
  })
})

test.group('Get', () => {
  test('read optional objects, arrays, and tuples', ({ expectTypeOf }) => {
    expectTypeOf<Get<Input, 'account.type'>>().toEqualTypeOf<'person' | 'company' | undefined>()
    expectTypeOf<Get<Input, 'lines.0.quantity'>>().toEqualTypeOf<number | undefined>()
    expectTypeOf<Get<Input, 'tuple.0.code'>>().toEqualTypeOf<string>()
  })

  test('apply a custom separator', ({ expectTypeOf }) => {
    expectTypeOf<Get<Input, 'account/type', { separator: '/' }>>().toEqualTypeOf<
      'person' | 'company' | undefined
    >()
  })
})

test.group('Basic helpers', () => {
  test('detect any and never', ({ expectTypeOf }) => {
    expectTypeOf<IsAny<any>>().toEqualTypeOf<true>()
    expectTypeOf<IsAny<unknown>>().toEqualTypeOf<false>()
    expectTypeOf<IsNever<never>>().toEqualTypeOf<true>()
    expectTypeOf<IsNever<undefined>>().toEqualTypeOf<false>()
  })

  test('read array members and widen literals', ({ expectTypeOf }) => {
    expectTypeOf<ArrayElement<readonly ['one', 'two']>>().toEqualTypeOf<'one' | 'two'>()
    expectTypeOf<ArrayElement<{ value: string }>>().toEqualTypeOf<never>()
    expectTypeOf<LiteralToPrimitive<'one' | 2 | true>>().toEqualTypeOf<string | number | boolean>()
  })
})
