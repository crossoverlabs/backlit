import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { resolve, relative } from 'node:path'
import ts from 'typescript'

const root = resolve(import.meta.dirname, '../../..')
const entries = [
  { name: 'sdk', title: 'SDK API', path: 'main', module: '@backlit/sdk' },
  {
    name: 'types',
    title: 'SDK types',
    path: 'types',
    module: '@backlit/sdk/types',
  },
  {
    name: 'symbols',
    title: 'SDK symbols',
    path: 'symbols',
    module: '@backlit/sdk/symbols',
  },
]
const files = entries.map((entry) =>
  resolve(root, `packages/sdk/dist/${entry.path}.d.ts`)
)
const program = ts.createProgram(files, {
  target: ts.ScriptTarget.ESNext,
  module: ts.ModuleKind.NodeNext,
  skipLibCheck: true,
})
const checker = program.getTypeChecker()
const printer = ts.createPrinter({ removeComments: true })
const output = resolve(import.meta.dirname, '../docs/reference/api')
await mkdir(output, { recursive: true })
let count = 0
for (const [index, entry] of entries.entries()) {
  const source = program.getSourceFile(files[index]!)
  if (!source)
    throw new Error('Build @backlit/sdk before generating its reference.')
  const module = checker.getSymbolAtLocation(source)!
  const exports = checker
    .getExportsOfModule(module)
    .sort((a, b) => a.name.localeCompare(b.name))
  let text = `---\ntitle: ${entry.title}\ndescription: Complete public declarations from ${entry.module}.\n---\n\n`
  text += `This page is generated from the built SDK declarations. Import these names\nfrom \`${entry.module}\`. The signatures include overloads, type parameters,\noptions, and public members. Do not edit this page by hand.\n\n`
  text += `Start with [App and areas](/reference/app), [Resources](/reference/resources),\n[Search state](/reference/state), or [Extensions](/advanced/extensions) for usage.\n\n`
  for (const exported of exports) {
    const symbol =
      exported.flags & ts.SymbolFlags.Alias
        ? checker.getAliasedSymbol(exported)
        : exported
    const declarations = symbol.getDeclarations()
    if (!declarations?.length)
      throw new Error(
        `Missing declaration for ${entry.module}:${exported.name}`
      )
    const snippets = declarations.map((declaration) => {
      let node: ts.Node = declaration
      if (ts.isVariableDeclaration(node)) node = node.parent.parent
      if (ts.isClassDeclaration(node)) {
        node = ts.factory.updateClassDeclaration(
          node,
          node.modifiers,
          node.name,
          node.typeParameters,
          node.heritageClauses,
          node.members.filter(
            (member) =>
              !member.name ||
              (!ts.isPrivateIdentifier(member.name) &&
                !(
                  ts.canHaveModifiers(member) &&
                  ts
                    .getModifiers(member)
                    ?.some(
                      (modifier) =>
                        modifier.kind === ts.SyntaxKind.PrivateKeyword ||
                        modifier.kind === ts.SyntaxKind.ProtectedKeyword
                    )
                ))
          )
        )
      }
      return printer
        .printNode(ts.EmitHint.Unspecified, node, declaration.getSourceFile())
        .trim()
    })
    text += `## ${exported.name}\n\n\`\`\`ts title="${entry.module}"\n${[...new Set(snippets)].join('\n')}\n\`\`\`\n\n`
  }
  const file = resolve(output, `${entry.name}.mdx`)
  if (process.argv.includes('--check')) {
    const saved = await readFile(file, 'utf8').catch(() => '')
    if (saved !== text)
      throw new Error(
        `${relative(root, file)} is stale. Run pnpm --filter @backlit/docs docs:generate.`
      )
  } else await writeFile(file, text)
  count += exports.length
}
console.log(
  `API reference covers ${count} exports across ${entries.length} entry points.`
)
