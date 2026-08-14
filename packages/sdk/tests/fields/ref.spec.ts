/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { RefField } from '@backlit/contract'

import { TO_NODE } from '../../src/symbols.ts'
import { linkTo } from '../../src/builders/link_target.ts'
import { ORG_LINK, ORG_LINK_NODE, ORG_REF, ORG_DETAIL } from '../helpers.ts'
import { fields, type RefFieldBuilder } from '../../src/builders/fields/main.ts'

test.group('Field | ref | node', () => {
  test('produce a node with every option set', ({ assert }) => {
    const node = fields
      .ref('org', ORG_REF.to, ORG_REF.displayKey, {
        label: 'Organisation',
        displayVariant: ORG_LINK,
        cardinality: 'one',
      })
      [TO_NODE]()

    assert.deepEqual(node, {
      kind: 'ref',
      name: 'org',
      label: 'Organisation',
      displayKey: 'name',
      displayVariant: ORG_LINK_NODE,
      cardinality: 'one',
    })
  })

  test('carry only direction and display with the required arguments', ({ assert }) => {
    assert.deepEqual(fields.ref('org', ORG_REF.to, ORG_REF.displayKey)[TO_NODE](), {
      kind: 'ref',
      name: 'org',
      label: '',
      displayKey: 'name',
    })
  })

  test('omit the cardinality and the variant when never set', ({ assert }) => {
    const node = fields.ref('org', ORG_REF.to, ORG_REF.displayKey)[TO_NODE]()
    assert.notProperty(node, 'cardinality')
    assert.notProperty(node, 'displayVariant')
  })

  test('map a param to a different record key through the link', ({ assert }) => {
    const node = fields
      .ref('org', ORG_REF.to, ORG_REF.displayKey, {
        displayVariant: linkTo(() => ORG_DETAIL, { params: { id: 'org_id' } }),
      })
      [TO_NODE]()

    assert.deepEqual(node.displayVariant, { ...ORG_LINK_NODE, argsKeys: ['org_id'] })
  })
})

test.group('Field | ref | types', () => {
  test('preserve the field name as a literal', ({ expectTypeOf }) => {
    expectTypeOf(fields.ref('org', ORG_REF.to, ORG_REF.displayKey)).toEqualTypeOf<
      RefFieldBuilder<'org'>
    >()
  })

  test('emit a node assignable to the contract type', ({ expectTypeOf }) => {
    expectTypeOf(fields.ref('org', ORG_REF.to, ORG_REF.displayKey)[TO_NODE]()).toExtend<RefField>()
  })

  test('reject a cardinality outside the allowed union', () => {
    // @ts-expect-error 'several' is not a Cardinality
    fields.ref('org', ORG_REF.to, ORG_REF.displayKey, { cardinality: 'several' })
  })

  test('keep the relation declaration outside field configuration', () => {
    const org = fields.ref('org', ORG_REF.to, ORG_REF.displayKey)

    // @ts-expect-error A new display key defines a different relation.
    org.configure({ displayKey: 'id' })
  })

  test('reject a link param the target view never declared', () => {
    // @ts-expect-error 'slug' is not a param of ORG_DETAIL
    linkTo(() => ORG_DETAIL, { params: { slug: 'org_slug' } })
  })
})

test.group('Field | ref | clone', () => {
  test('copy the full configuration', ({ assert }) => {
    const source = fields.ref('org', ORG_REF.to, ORG_REF.displayKey, {
      label: 'Organisation',
      displayVariant: ORG_LINK,
      cardinality: 'many',
    })

    assert.deepEqual(source.clone()[TO_NODE](), source[TO_NODE]())
  })

  test('let the clone carry its own display variant', ({ assert }) => {
    const source = fields.ref('org', ORG_REF.to, ORG_REF.displayKey)
    const clone = source.configure({ displayVariant: ORG_LINK })

    // The clone gained a link; the source it was copied from did not.
    assert.notProperty(source[TO_NODE](), 'displayVariant')
    assert.deepEqual(clone[TO_NODE]().displayVariant, ORG_LINK_NODE)
  })
})
