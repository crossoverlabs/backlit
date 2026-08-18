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
import { EMIT_CONTEXT, ORG_DETAIL, ORG_REF, ORGS, valueFor } from '../helpers.ts'
import { fields, type RefFieldBuilder } from '../../src/builders/fields/main.ts'

/** The display field's node, as the ref nests it: the target's own field. */
const NAME_NODE = { kind: 'text' as const, name: 'name', label: '' }

test.group('Field | ref | node', () => {
  test('produce a node with every option set', ({ assert }) => {
    const node = fields
      .ref('org', ORG_REF.to, {
        label: 'Organisation',
        display: 'name',
        cardinality: 'one',
      })
      [TO_NODE](EMIT_CONTEXT)

    assert.deepEqual(node, {
      kind: 'ref',
      name: 'org',
      label: 'Organisation',
      display: NAME_NODE,
      cardinality: 'one',
    })
  })

  test('carry direction and display with the required arguments', ({ assert }) => {
    assert.deepEqual(fields.ref('org', ORG_REF.to, { display: 'name' })[TO_NODE](EMIT_CONTEXT), {
      kind: 'ref',
      name: 'org',
      label: '',
      display: NAME_NODE,
    })
  })

  test('omit the cardinality when never set', ({ assert }) => {
    const node = fields.ref('org', ORG_REF.to, { display: 'name' })[TO_NODE](EMIT_CONTEXT)
    assert.notProperty(node, 'cardinality')
  })

  test('nest a configured display field as given', ({ assert }) => {
    const node = fields
      .ref('org', ORG_REF.to, {
        display: ORGS.get('name').configure({
          displayVariant: linkTo(
            () => ORG_DETAIL,
            (org) => [org.id]
          ),
        }),
      })
      [TO_NODE](EMIT_CONTEXT)

    assert.deepEqual(node.display, {
      ...NAME_NODE,
      displayVariant: { kind: 'link', resource: 'orgs', view: 'detail' },
    })
  })
})

test.group('Field | ref | value', () => {
  test('delegate the related record to the display field', ({ assert }) => {
    const org = fields.ref('org', ORG_REF.to, { display: 'name' })
    const node = org[TO_NODE](EMIT_CONTEXT)

    const { result, reason } = valueFor(org, { org: { name: 'Acme' } }, node)
    assert.equal(result, 'Acme')
    assert.isUndefined(reason)
  })

  test('complete a link on the display field itself', ({ assert }) => {
    const org = fields.ref('org', ORG_REF.to, {
      display: ORGS.get('name').configure({
        displayVariant: linkTo(
          () => ORG_DETAIL,
          (record) => [record.id]
        ),
      }),
    })
    const node = org[TO_NODE](EMIT_CONTEXT)

    const { result } = valueFor(org, { org: { id: '1', name: 'Acme' } }, node)
    assert.deepEqual(result, { value: 'Acme', args: ['1'] })
  })

  test('produce one value per related record for a many relation', ({ assert }) => {
    const org = fields.ref('org', ORG_REF.to, { display: 'name', cardinality: 'many' })
    const node = org[TO_NODE](EMIT_CONTEXT)

    const { result } = valueFor(org, { org: [{ name: 'Acme' }, { name: 'Umbrella' }] }, node)
    assert.deepEqual(result, ['Acme', 'Umbrella'])
  })

  test('keep null as no relation', ({ assert }) => {
    const org = fields.ref('org', ORG_REF.to, { display: 'name' })
    const node = org[TO_NODE](EMIT_CONTEXT)

    const { result, reason } = valueFor(org, { org: null }, node)
    assert.isNull(result)
    assert.isUndefined(reason)
  })

  test('report a member that is not a record', ({ assert }) => {
    const org = fields.ref('org', ORG_REF.to, { display: 'name' })
    const node = org[TO_NODE](EMIT_CONTEXT)

    const { result, reason } = valueFor(org, { org: 'Acme' }, node)
    assert.isUndefined(result)
    assert.equal(reason, 'expected a related record, got string')
  })

  test('report the field missing from the record', ({ assert }) => {
    const org = fields.ref('org', ORG_REF.to, { display: 'name' })
    const node = org[TO_NODE](EMIT_CONTEXT)

    const { result, reason } = valueFor(org, {}, node)
    assert.isUndefined(result)
    assert.equal(reason, 'the field is missing from the record')
  })
})

test.group('Field | ref | types', () => {
  test('preserve the field name as a literal', ({ expectTypeOf }) => {
    expectTypeOf(fields.ref('org', ORG_REF.to, { display: 'name' })).toExtend<
      RefFieldBuilder<'org'>
    >()
  })

  test('emit a node assignable to the contract type', ({ expectTypeOf }) => {
    expectTypeOf(
      fields.ref('org', ORG_REF.to, { display: 'name' })[TO_NODE](EMIT_CONTEXT)
    ).toExtend<RefField>()
  })

  test('reject a cardinality outside the allowed union', () => {
    // @ts-expect-error 'several' is not a Cardinality
    fields.ref('org', ORG_REF.to, { display: 'name', cardinality: 'several' })
  })

  test('reject a display name the target resource never declared', () => {
    // @ts-expect-error 'title' is not a field of ORGS
    fields.ref('org', ORG_REF.to, { display: 'title' })
  })

  test('reject an args tuple the target view never declared', () => {
    linkTo(
      () => ORG_DETAIL,
      // @ts-expect-error the view declares one param, not two
      (org: { id: string }) => [org.id, org.id]
    )
  })

  test('require the args when the view declares params', () => {
    // @ts-expect-error the view declares a param, so the args are not optional
    linkTo(() => ORG_DETAIL)
  })
})

test.group('Field | ref | clone', () => {
  test('copy the full configuration', ({ assert }) => {
    const source = fields.ref('org', ORG_REF.to, {
      label: 'Organisation',
      display: 'name',
      cardinality: 'many',
    })

    assert.deepEqual(source.clone()[TO_NODE](EMIT_CONTEXT), source[TO_NODE](EMIT_CONTEXT))
  })

  test('let the clone carry its own cardinality', ({ assert }) => {
    const source = fields.ref('org', ORG_REF.to, { display: 'name' })
    const clone = source.configure({ cardinality: 'many' })

    assert.notProperty(source[TO_NODE](EMIT_CONTEXT), 'cardinality')
    assert.equal(clone[TO_NODE](EMIT_CONTEXT).cardinality, 'many')
  })
})
