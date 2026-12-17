/**
 * The `@eslint-react` plugin for oxlint. oxlint loads it as a JS plugin.
 *
 * Oxlint does not provide TypeScript types to JavaScript plugins.
 * For rules that need types, typescript-estree parses the file again
 * using the package’s TypeScript project.
 */

import fs from 'node:fs'
import path from 'node:path'
import reactPlugin from '@eslint-react/eslint-plugin'
import { visitorKeys } from '@typescript-eslint/visitor-keys'
import { parseAndGenerateServices } from '@typescript-eslint/typescript-estree'

/** The rules of `@eslint-react` that read TypeScript types. */
const TYPED_RULES = ['no-leaked-conditional-rendering', 'no-unused-props']

/** The folder of the nearest `tsconfig.json`, which the TypeScript project uses. */
function nearestTsconfigDir(file) {
  let dir = path.dirname(file)
  while (true) {
    if (fs.existsSync(path.join(dir, 'tsconfig.json'))) {
      return dir
    }
    const parentDir = path.dirname(dir)
    if (parentDir === dir) {
      return process.cwd()
    }
    dir = parentDir
  }
}

const keyOf = (node) => `${node.type}:${node.range[0]}:${node.range[1]}`

/** Indexes each node of an AST by its type and range. */
function indexByRange(ast) {
  const index = new Map()
  const walk = (node) => {
    if (!node || typeof node.type !== 'string') {
      return
    }
    const key = keyOf(node)
    if (!index.has(key)) {
      index.set(key, node)
    }
    for (const childKey of visitorKeys[node.type] ?? []) {
      const child = node[childKey]
      if (Array.isArray(child)) {
        child.forEach(walk)
      } else {
        walk(child)
      }
    }
  }
  walk(ast)
  return index
}

const servicesCache = new Map()

/**
 * Match oxlint nodes to typescript-estree nodes by type and source range
 * so type-aware rules can query the TypeScript compiler.
 */
function typeServicesFor(context) {
  const file = context.filename
  const text = context.sourceCode.text
  const cached = servicesCache.get(file)
  if (cached && cached.text === text) {
    return cached.services
  }

  const { ast, services } = parseAndGenerateServices(text, {
    filePath: file,
    projectService: true,
    tsconfigRootDir: nearestTsconfigDir(file),
    range: true,
    loc: true,
    jsx: file.endsWith('x'),
  })
  const estreeIndex = indexByRange(ast)
  const oxlintIndex = indexByRange(context.sourceCode.ast)
  const toEstreeNode = (node) =>
    node && typeof node.type === 'string' ? (estreeIndex.get(keyOf(node)) ?? node) : node

  const mappedServices = { ...services }
  for (const [name, value] of Object.entries(services)) {
    if (typeof value === 'function') {
      mappedServices[name] = (node, ...rest) => value(toEstreeNode(node), ...rest)
    }
  }
  mappedServices.esTreeNodeToTSNodeMap = {
    get: (node) => services.esTreeNodeToTSNodeMap.get(toEstreeNode(node)),
    has: (node) => services.esTreeNodeToTSNodeMap.has(toEstreeNode(node)),
  }
  mappedServices.tsNodeToESTreeNodeMap = {
    get: (tsNode) => {
      const node = services.tsNodeToESTreeNodeMap.get(tsNode)
      return node && (oxlintIndex.get(keyOf(node)) ?? node)
    },
    has: (tsNode) => services.tsNodeToESTreeNodeMap.has(tsNode),
  }

  servicesCache.set(file, { text, services: mappedServices })
  return mappedServices
}

function withTypes(rule) {
  return {
    ...rule,
    create(context) {
      const services = typeServicesFor(context)
      const sourceCode = Object.create(context.sourceCode, { parserServices: { value: services } })
      const wrapped = Object.create(context, {
        sourceCode: { value: sourceCode },
        parserServices: { value: services },
      })
      return rule.create(wrapped)
    },
  }
}

const rules = { ...reactPlugin.rules }
for (const name of TYPED_RULES) {
  rules[name] = withTypes(reactPlugin.rules[name])
}

export default { meta: { name: '@eslint-react' }, rules }
