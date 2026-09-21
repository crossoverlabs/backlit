import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { resolve, relative } from 'node:path'
import ts from 'typescript'
import {
  ExamplesCollection,
  type ExampleTarget,
} from '../src/backlit_examples.ts'

const docs = resolve(import.meta.dirname, '../docs')
async function filesIn(directory: string): Promise<string[]> {
  const files: string[] = []
  for (const item of await readdir(directory, { withFileTypes: true })) {
    const path = resolve(directory, item.name)
    files.push(...(item.isDirectory() ? await filesIn(path) : [path]))
  }
  return files
}

/** Reads static JSX props without evaluating code from a page. */
function valueOf(node: ts.Node): unknown {
  if (ts.isStringLiteral(node)) return node.text
  if (ts.isNumericLiteral(node)) return Number(node.text)
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false
  if (node.kind === ts.SyntaxKind.NullKeyword) return null
  if (ts.isArrayLiteralExpression(node)) return node.elements.map(valueOf)
  if (ts.isObjectLiteralExpression(node))
    return Object.fromEntries(
      node.properties.map((property) => {
        if (!ts.isPropertyAssignment(property))
          throw new Error('Example props must be static.')
        return [
          ts.isIdentifier(property.name)
            ? property.name.text
            : valueOf(property.name),
          valueOf(property.initializer),
        ]
      })
    )
  throw new Error(`Unsupported example prop: ${node.getText()}`)
}

const contentFiles = await filesIn(docs)
const pages = contentFiles.filter((path) => path.endsWith('.mdx'))
const routes = new Map(
  pages.map((path) => [
    '/' +
      relative(docs, path)
        .replace(/(?:\/index)?\.mdx$/, '')
        .replace(/^index$/, ''),
    path,
  ])
)
const examples: {
  path: string
  target: ExampleTarget
  status: number
  page: string
}[] = []
const sources = new Map(
  await Promise.all(
    pages.map(async (path) => [path, await readFile(path, 'utf8')] as const)
  )
)
for (const [page, source] of sources) {
  // Links in code blocks are examples, not navigation.
  const content = source.replace(/```[^\n]*\n[\s\S]*?```/g, '')
  for (const link of content.matchAll(/(?:href=["']|\]\()(\/[^\s"')>]+)/g)) {
    const [route, anchor] = link[1]!.split('#')
    const linked = routes.get(route!.replace(/\/$/, '') || '/')
    assert.ok(
      linked,
      `${relative(docs, page)} links to missing page ${link[1]}`
    )
    if (anchor) {
      const headings = [
        ...sources.get(linked)!.matchAll(/^#{1,6} (.+)$/gm),
      ].map((heading) =>
        heading[1]!
          .toLowerCase()
          .replace(/[^\w\s-]/g, '')
          .replace(/\s+/g, '-')
      )
      assert.ok(headings.includes(anchor), `Missing anchor: ${link[1]}`)
    }
  }
  for (const match of source.matchAll(/<BacklitExample\b[\s\S]*?\/>/g)) {
    const ast = ts.createSourceFile(
      'example.tsx',
      match[0],
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX
    )
    const statement = ast.statements[0]
    assert.ok(
      statement &&
        ts.isExpressionStatement(statement) &&
        ts.isJsxSelfClosingElement(statement.expression)
    )
    const props: Record<string, unknown> = {}
    for (const attribute of statement.expression.attributes.properties) {
      assert.ok(ts.isJsxAttribute(attribute) && attribute.initializer)
      const initializer = attribute.initializer
      props[attribute.name.getText(ast)] = ts.isJsxExpression(initializer)
        ? valueOf(initializer.expression!)
        : valueOf(initializer)
    }
    assert.equal(typeof props.path, 'string')
    const args = props.args as string[] | undefined
    examples.push({
      path: props.path as string,
      page,
      status: (props.expectedStatus as number) ?? 200,
      target:
        typeof props.action === 'string'
          ? { kind: 'action', name: props.action, payload: props.payload, args }
          : { kind: 'view', name: props.view as string, args },
    })
  }
}

const menu = await readFile(resolve(docs, '../blume.config.ts'), 'utf8')
const navigation = new Set(
  [
    ...menu.matchAll(
      /'(\/(?:introduction|sdui|concepts|getting-started|extensions|manifesto|reference|advanced)[^']*)'/g
    ),
  ].map((match) => match[1])
)
for (const [route] of routes)
  if (route !== '/')
    assert.ok(navigation.has(route), `Page missing from navigation: ${route}`)
for (const route of navigation)
  assert.ok(routes.has(route!), `Navigation points to missing page: ${route}`)

const allExampleFiles = await filesIn(resolve(docs, '../examples'))
const exampleFiles = allExampleFiles.filter((path) => path.endsWith('.ts'))
const referenced = new Set(
  examples.map((example) => resolve(docs, '../examples', example.path))
)
for (const path of exampleFiles)
  assert.ok(referenced.has(resolve(path, '..')), `Unused example file: ${path}`)

const collection = new ExamplesCollection(resolve(docs, '../examples'))
const queue = [...examples]
const failures: string[] = []
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (queue.length) {
      const example = queue.shift()!
      try {
        const rendered = await collection.render(example.path, example.target)
        assert.equal(
          rendered.response.status,
          example.status,
          `${relative(docs, example.page)}: ${example.path}`
        )
        if (example.target.kind === 'view' && example.status === 200) {
          assert.ok(
            rendered.response.kind === 'success' &&
              'node' in rendered.response &&
              rendered.response.node.kind === 'view',
            `Example ${example.path} did not return a view.`
          )
        }
      } catch (error) {
        failures.push(`${relative(docs, example.page)}: ${String(error)}`)
      }
    }
  })
)
assert.equal(failures.length, 0, failures.join('\n'))

// A custom remapper example must not change a later example's output.
const target = { kind: 'view', name: 'list' } as const
const before = await collection.render('table/remapping', target)
await collection.render('table/custom_remapper', target)
const after = await collection.render('table/remapping', target)
assert.deepEqual(after.response, before.response)
await assert.rejects(() =>
  collection.render('table/basic', { kind: 'view', name: 'missing' }, 200)
)
console.log(
  `Checked ${pages.length} pages, ${examples.length} examples, navigation, links, and remapper isolation.`
)
