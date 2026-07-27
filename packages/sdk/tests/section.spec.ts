/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { SectionNode } from '@backlit/contract'

import { table } from '../src/builders/table.ts'
import { section } from '../src/builders/section.ts'
import { RESOLVE, RESOLVE_FOR } from '../src/symbols.ts'

test.group('Section', () => {
  test('emit a section node with its title and an empty content slot', async ({ assert }) => {
    const node = await section('Revenue')[RESOLVE]({})

    assert.deepEqual(node, { kind: 'section', title: 'Revenue', slots: { content: [] } })
  })

  test('emit the description only when one is authored', async ({ assert }) => {
    const bare = await section('Revenue')[RESOLVE]({})
    const described = await section('Revenue').useDescription('Rolling 30 days')[RESOLVE]({})

    assert.notProperty(bare, 'description')
    assert.equal(described.description, 'Rolling 30 days')
  })

  test('resolve each child through its own builder', async ({ assert }) => {
    const node = await section('Revenue')
      .useContent([table().setColumns([]).withData([])])
      [RESOLVE]({})

    assert.lengthOf(node.slots.content, 1)
    assert.equal(node.slots.content[0]!.kind, 'table')
  })

  test('hold a section, which is how subsections are written', async ({ assert }) => {
    const node = await section('Revenue')
      .useContent([section('By channel')])
      [RESOLVE]({})

    assert.equal(node.slots.content[0]!.kind, 'section')
  })

  test('find nothing for a zone that is not below it', async ({ assert }) => {
    const found = await section('Revenue')
      .useContent([section('By channel'), table().setColumns([]).withData([])])
      [RESOLVE_FOR]({}, 'orders')

    assert.isUndefined(found)
  })

  test('emit a node assignable to the contract type', async ({ expectTypeOf }) => {
    expectTypeOf(await section('Revenue')[RESOLVE]({})).toExtend<SectionNode>()
  })
})
