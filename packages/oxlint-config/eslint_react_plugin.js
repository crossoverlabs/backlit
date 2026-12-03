/**
 * The `@eslint-react` plugin for oxlint. oxlint loads it as a JS plugin.
 *
 * Each rule passes through unchanged, except the rules that need type
 * information. oxlint gives no type information to a JS plugin, so those rules
 * get it from typescript-estree, which parses the file again with the
 * TypeScript project of the package.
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
    const up = path.dirname(dir)
    if (up === dir) {
      return process.cwd()
    }
    dir = up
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
 * Parses the file with the TypeScript project, and joins the nodes of
 * typescript-estree to the nodes that oxlint gives the rule, by their type and
 * range.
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
  const own = (node) =>
    node && typeof node.type === 'string' ? (estreeIndex.get(keyOf(node)) ?? node) : node

  const mapped = { ...services }
  for (const [name, value] of Object.entries(services)) {
    if (typeof value === 'function') {
      mapped[name] = (node, ...rest) => value(own(node), ...rest)
    }
  }
  mapped.esTreeNodeToTSNodeMap = {
    get: (node) => services.esTreeNodeToTSNodeMap.get(own(node)),
    has: (node) => services.esTreeNodeToTSNodeMap.has(own(node)),
  }
  mapped.tsNodeToESTreeNodeMap = {
    get: (tsNode) => {
      const node = services.tsNodeToESTreeNodeMap.get(tsNode)
      return node && (oxlintIndex.get(keyOf(node)) ?? node)
    },
    has: (tsNode) => services.tsNodeToESTreeNodeMap.has(tsNode),
  }

  servicesCache.set(file, { text, services: mapped })
  return mapped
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
