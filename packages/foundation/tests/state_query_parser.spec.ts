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

import { StateQueryParser, stateQueryParser } from '../src/main.ts'
import type { RawStateRecord } from '../src/types.ts'

test.group('StateQueryParser | parsing', () => {
  test('return empty null-prototype records for an empty query string ({label})')
    .with([
      { label: 'empty string', query: '' },
      { label: 'question mark only', query: '?' },
      { label: 'repeated delimiters', query: '?&&&' },
    ])
    .run(({ assert }, { query }) => {
      const result = stateQueryParser.parse(query)

      assert.deepEqual(Object.keys(result.viewState), [])
      assert.deepEqual(Object.keys(result.embedStates), [])
      assert.isNull(Object.getPrototypeOf(result.viewState))
      assert.isNull(Object.getPrototypeOf(result.embedStates))
    })

  test('parse nested bracket keys and repeated arrays for v and e with or without leading ?')
    .with([
      {
        label: 'with leading ?',
        query:
          '?v[page]=2&v[status]=paid&v[status]=open&v[filter][currency]=USD&v[filter][tags]=vip&v[filter][tags]=urgent&e[totals][sort]=asc&e[totals][status]=open&e[totals][status]=draft&e[totals][filter][min]=100',
      },
      {
        label: 'without leading ?',
        query:
          'v[page]=2&v[status]=paid&v[status]=open&v[filter][currency]=USD&v[filter][tags]=vip&v[filter][tags]=urgent&e[totals][sort]=asc&e[totals][status]=open&e[totals][status]=draft&e[totals][filter][min]=100',
      },
    ])
    .run(({ assert }, { query }) => {
      const { viewState, embedStates } = stateQueryParser.parse(query)

      assert.deepEqual(
        viewState,
        Object.assign(Object.create(null), {
          page: '2',
          status: ['paid', 'open'],
          filter: Object.assign(Object.create(null), {
            currency: 'USD',
            tags: ['vip', 'urgent'],
          }),
        })
      )
      assert.deepEqual(
        embedStates,
        Object.assign(Object.create(null), {
          totals: Object.assign(Object.create(null), {
            sort: 'asc',
            status: ['open', 'draft'],
            filter: Object.assign(Object.create(null), {
              min: '100',
            }),
          }),
        })
      )
    })

  test('parse literal and percent-encoded bracket keys identically ({label})')
    .with([
      {
        label: 'uppercase %5B/%5D',
        encoded:
          '?v%5Bpage%5D=2&v%5Bfilter%5D%5Bstatus%5D=paid&v%5Bfilter%5D%5Bstatus%5D=open&e%5Btotals%5D%5Bcurrency%5D=USD',
      },
      {
        label: 'lowercase %5b/%5d',
        encoded:
          '?v%5bpage%5d=2&v%5bfilter%5d%5bstatus%5d=paid&v%5bfilter%5d%5bstatus%5d=open&e%5btotals%5d%5bcurrency%5d=USD',
      },
    ])
    .run(({ assert }, { encoded }) => {
      const literal = stateQueryParser.parse(
        '?v[page]=2&v[filter][status]=paid&v[filter][status]=open&e[totals][currency]=USD'
      )
      const percentEncoded = stateQueryParser.parse(encoded)

      assert.deepEqual(percentEncoded, literal)
    })

  test('preserve encoded bracket characters inside parameter values without double-decoding', ({
    assert,
  }) => {
    const { viewState } = stateQueryParser.parse(
      '?v[literal]=a[b]&v[encoded]=a%5Bb%5D&v[double]=%255B&v[token]=abc=def=='
    )

    assert.equal(viewState.literal, 'a[b]')
    assert.equal(viewState.encoded, 'a[b]')
    assert.equal(viewState.double, '%5B')
    assert.equal(viewState.token, 'abc=def==')
  })

  test('preserve all-digit hashed embed IDs without converting e into a sparse array', ({
    assert,
  }) => {
    const single = stateQueryParser.parse('?e[1234567890][page]=3')
    const zero = stateQueryParser.parse('?e[0][page]=2')

    assert.isNull(Object.getPrototypeOf(single.embedStates))
    assert.deepEqual(
      single.embedStates['1234567890'],
      Object.assign(Object.create(null), { page: '3' })
    )
    assert.deepEqual(zero.embedStates['0'], Object.assign(Object.create(null), { page: '2' }))
  })

  test('preserve empty values and bare keys inside v and e', ({ assert }) => {
    const { viewState, embedStates } = stateQueryParser.parse(
      '?v[empty]=&v[bare]&e[totals][empty]=&e[totals][bare]'
    )

    assert.equal(viewState.empty, '')
    assert.equal(viewState.bare, '')
    assert.equal(embedStates.totals?.empty, '')
    assert.equal(embedStates.totals?.bare, '')
  })

  test('build null-prototype objects at every nesting level', ({ assert }) => {
    const { viewState, embedStates } = stateQueryParser.parse(
      '?v[filter][range][min]=10&e[totals][filter][currency]=USD'
    )

    assert.isNull(Object.getPrototypeOf(viewState))
    assert.isNull(Object.getPrototypeOf(viewState.filter))
    assert.isNull(Object.getPrototypeOf((viewState.filter as RawStateRecord).range))
    assert.isNull(Object.getPrototypeOf(embedStates))
    assert.isNull(Object.getPrototypeOf(embedStates.totals))
    assert.isNull(Object.getPrototypeOf(embedStates.totals?.filter))
  })

  test('preserve Object.prototype property names such as toString as plain string values', ({
    assert,
  }) => {
    const { viewState } = stateQueryParser.parse(
      '?v[toString]=root&v[filter][toString]=nested&v[filter][valueOf]=one&v[filter][valueOf]=two'
    )

    assert.equal(viewState.toString, 'root')
    assert.equal((viewState.filter as RawStateRecord).toString, 'nested')
    assert.deepEqual((viewState.filter as RawStateRecord).valueOf, ['one', 'two'])
  })

  test('parse repeated trailing empty bracket array keys for v and e', ({ assert }) => {
    const { viewState, embedStates } = stateQueryParser.parse(
      '?v[status][]=paid&v[status][]=open&e[totals][tags][]=vip&e[totals][tags][]=urgent'
    )

    assert.deepEqual(viewState, Object.assign(Object.create(null), { status: ['paid', 'open'] }))
    assert.deepEqual(
      embedStates,
      Object.assign(Object.create(null), {
        totals: Object.assign(Object.create(null), { tags: ['vip', 'urgent'] }),
      })
    )
  })

  test('decode plus characters as spaces in key segments', ({ assert }) => {
    const { viewState, embedStates } = stateQueryParser.parse(
      '?v[sort+order]=desc&e[a+b+c][page]=1'
    )

    assert.deepEqual(viewState, Object.assign(Object.create(null), { 'sort order': 'desc' }))
    assert.deepEqual(
      embedStates,
      Object.assign(Object.create(null), {
        'a b c': Object.assign(Object.create(null), { page: '1' }),
      })
    )
  })
})

test.group('StateQueryParser | isolation and malformed input', () => {
  test('ignore foreign host query params and keep only v and e namespaces', ({ assert }) => {
    const { viewState, embedStates } = stateQueryParser.parse(
      '?utm_source=newsletter&tab=billing&view[page]=9&v[page]=2&e[totals][sort]=desc'
    )

    assert.deepEqual(viewState, Object.assign(Object.create(null), { page: '2' }))
    assert.deepEqual(
      embedStates,
      Object.assign(Object.create(null), {
        totals: Object.assign(Object.create(null), { sort: 'desc' }),
      })
    )
  })

  test('ignore scalar and non-object root values under v and e ({label})')
    .with([
      { label: 'scalar v', query: '?v=scalar' },
      { label: 'scalar e', query: '?e=scalar' },
      { label: 'scalar e[totals]', query: '?e[totals]=scalar' },
      { label: 'repeated scalar v', query: '?v=a&v=b' },
      { label: 'empty bracket v[]', query: '?v[]=a' },
      { label: 'empty embed id e[][page]', query: '?e[][page]=1' },
      { label: 'trailing empty bracket on embed root e[totals][]', query: '?e[totals][]=scalar' },
    ])
    .run(({ assert }, { query }) => {
      const { viewState, embedStates } = stateQueryParser.parse(query)

      assert.deepEqual(Object.keys(viewState), [])
      assert.deepEqual(Object.keys(embedStates), [])
    })

  test('tolerate malformed bracket keys without throwing while preserving valid pairs', ({
    assert,
  }) => {
    const { viewState, embedStates } = stateQueryParser.parse(
      '?v[unclosed=1&v[a]trailing=2&v[nested[bracket]]=3&v[a][][b]=4&v[page]=2&e[totals][ok]=yes'
    )

    assert.equal(viewState.page, '2')
    assert.deepEqual(
      embedStates,
      Object.assign(Object.create(null), {
        totals: Object.assign(Object.create(null), { ok: 'yes' }),
      })
    )
  })

  test('fall back to raw text on malformed percent-encoding without throwing', ({ assert }) => {
    const { viewState } = stateQueryParser.parse('?v[%ZZ]=%E0%A4%A')

    assert.equal(viewState['%ZZ'], '%E0%A4%A')
  })

  test('drop non-string arrays and omit nested objects left empty after sanitization', ({
    assert,
  }) => {
    const { viewState } = stateQueryParser.parse(
      '?v[items][0][name]=foo&v[filter][items][0][name]=bar&v[mixed][nested]=1&v[mixed]=2&v[page]=2'
    )

    assert.deepEqual(
      viewState,
      Object.assign(Object.create(null), {
        mixed: ['2'],
        page: '2',
      })
    )
  })

  test('omit embed slices whose entries are all discarded during sanitization', ({ assert }) => {
    const { embedStates } = stateQueryParser.parse(
      '?e[totals][items][0][name]=foo&e[lines][page]=1'
    )

    assert.deepEqual(
      embedStates,
      Object.assign(Object.create(null), {
        lines: Object.assign(Object.create(null), { page: '1' }),
      })
    )
  })
})

test.group('StateQueryParser | security', () => {
  test('strip __proto__, constructor and prototype keys at every level without polluting Object.prototype', ({
    assert,
  }) => {
    const { viewState, embedStates } = stateQueryParser.parse(
      [
        'v[__proto__][polluted]=1',
        'v[%5F%5Fproto%5F%5F][encodedPolluted]=1',
        'v[constructor][prototype][polluted]=2',
        'v[prototype]=3',
        'v[filter][__proto__]=4',
        'v[filter][constructor]=5',
        'v[filter][prototype]=6',
        'v[filter][safe]=ok',
        'e[__proto__][page]=1',
        'e[%5F%5Fproto%5F%5F][page]=1',
        'e[constructor][page]=2',
        'e[prototype][page]=3',
        'e[totals][__proto__][polluted]=1',
        'e[totals][constructor]=2',
        'e[totals][prototype]=3',
        'e[totals][safe]=yes',
      ].join('&')
    )

    assert.isUndefined(({} as Record<string, unknown>).polluted)
    assert.isUndefined(({} as Record<string, unknown>).encodedPolluted)
    assert.isNull(Object.getPrototypeOf(viewState))
    assert.isNull(Object.getPrototypeOf(viewState.filter))
    assert.isNull(Object.getPrototypeOf(embedStates))
    assert.isNull(Object.getPrototypeOf(embedStates.totals))
    assert.isFalse(Object.hasOwn(viewState, '__proto__'))
    assert.isFalse(Object.hasOwn(viewState, 'constructor'))
    assert.isFalse(Object.hasOwn(viewState, 'prototype'))
    assert.deepEqual(viewState.filter, Object.assign(Object.create(null), { safe: 'ok' }))
    assert.isFalse(Object.hasOwn(embedStates, '__proto__'))
    assert.isFalse(Object.hasOwn(embedStates, 'constructor'))
    assert.isFalse(Object.hasOwn(embedStates, 'prototype'))
    assert.isUndefined(embedStates.page)
    assert.isFalse(Object.hasOwn(embedStates.totals ?? {}, '__proto__'))
    assert.isFalse(Object.hasOwn(embedStates.totals ?? {}, 'constructor'))
    assert.isFalse(Object.hasOwn(embedStates.totals ?? {}, 'prototype'))
    assert.equal(embedStates.totals?.safe, 'yes')
  })

  test('allow nesting up to max depth 8 and ignore paths deeper than 8', ({ assert }) => {
    const depthEight = 'v[a1][a2][a3][a4][a5][a6][a7][a8]=ok'
    const depthNine = 'v[b1][b2][b3][b4][b5][b6][b7][b8][b9]=tooDeep'
    const embedDepthEight = 'e[totals][a1][a2][a3][a4][a5][a6][a7][a8]=ok'
    const embedDepthNine = 'e[totals][b1][b2][b3][b4][b5][b6][b7][b8][b9]=tooDeep'

    const { viewState, embedStates } = stateQueryParser.parse(
      `?${depthEight}&${depthNine}&${embedDepthEight}&${embedDepthNine}`
    )

    let cursor: unknown = viewState
    for (let level = 1; level <= 8; level += 1) {
      cursor = (cursor as RawStateRecord)[`a${level}`]
    }
    assert.equal(cursor, 'ok')
    assert.isUndefined(viewState.b1)

    let embedCursor: unknown = embedStates.totals
    for (let level = 1; level <= 8; level += 1) {
      embedCursor = (embedCursor as RawStateRecord)[`a${level}`]
    }
    assert.equal(embedCursor, 'ok')
    assert.isUndefined(embedStates.totals?.b1)
  })

  test('ignore deeply nested payloads without overflowing the stack', ({ assert }) => {
    const deepBrackets = Array.from({ length: 500 }, (_, index) => `[k${index}]`).join('')

    const { viewState } = stateQueryParser.parse(`?v${deepBrackets}=boom&v[safe]=yes`)

    assert.deepEqual(viewState, Object.assign(Object.create(null), { safe: 'yes' }))
  })

  test('handle large sparse numeric indices without exhausting memory or time', ({ assert }) => {
    const { viewState } = stateQueryParser.parse('?v[items][4294967294]=ok')

    assert.deepEqual(viewState, Object.assign(Object.create(null), { items: ['ok'] }))
  })

  test('respect a custom maxDepth option for both view and embed state', ({ assert }) => {
    const parser = new StateQueryParser({ maxDepth: 2 })

    const { viewState, embedStates } = parser.parse(
      '?v[a][b]=kept&v[x][y][z]=dropped&e[totals][a][b]=kept&e[totals][x][y][z]=dropped'
    )

    assert.deepEqual(
      viewState,
      Object.assign(Object.create(null), {
        a: Object.assign(Object.create(null), { b: 'kept' }),
      })
    )
    assert.deepEqual(
      embedStates,
      Object.assign(Object.create(null), {
        totals: Object.assign(Object.create(null), {
          a: Object.assign(Object.create(null), { b: 'kept' }),
        }),
      })
    )
  })

  test('throw InvalidArgumentsException when maxDepth is not a positive integer ({label})')
    .with([
      { label: 'zero', maxDepth: 0 },
      { label: 'negative', maxDepth: -1 },
      { label: 'float', maxDepth: 2.5 },
      { label: 'NaN', maxDepth: Number.NaN },
      { label: 'Infinity', maxDepth: Number.POSITIVE_INFINITY },
    ])
    .run(({ assert }, { maxDepth }) => {
      assert.throws(
        () => new StateQueryParser({ maxDepth }),
        InvalidArgumentsException,
        'Invalid state query parser config. Option "maxDepth" must be a positive integer'
      )
    })
})
