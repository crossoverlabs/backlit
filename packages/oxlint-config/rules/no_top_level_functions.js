import path from 'node:path'

/** The name of a factory: `create` or `make`, then a capital letter. */
const FACTORY_NAME = /^(?:create|make)[A-Z]/

/** The function expressions that a `const` can hold. */
const FUNCTION_EXPRESSIONS = new Set(['ArrowFunctionExpression', 'FunctionExpression'])

/** The name of the block folder of a file in `src/<block>/`, in camelCase. */
function blockBuilderName(filename) {
  const parts = filename.split(path.sep)
  const srcFolderIndex = parts.indexOf('src')
  if (srcFolderIndex === -1 || parts.length - srcFolderIndex < 3) {
    return undefined
  }
  return parts[srcFolderIndex + 1].replace(/_([a-z0-9])/g, (_, letter) => letter.toUpperCase())
}

/** List the functions declared by this statement and flag inline exports. */
function topLevelFunctions(statement) {
  const isExportDeclaration =
    statement.type === 'ExportNamedDeclaration' || statement.type === 'ExportDefaultDeclaration'
  const node = isExportDeclaration ? statement.declaration : statement
  if (!node) {
    return []
  }
  if (
    [
      'FunctionDeclaration',
      'TSDeclareFunction',
      'FunctionExpression',
      'ArrowFunctionExpression',
    ].includes(node.type)
  ) {
    return [{ node, name: node.id?.name, isExportedInline: isExportDeclaration }]
  }
  if (node.type === 'VariableDeclaration') {
    return node.declarations
      .filter(
        (declarator) =>
          declarator.id.type === 'Identifier' && FUNCTION_EXPRESSIONS.has(declarator.init?.type)
      )
      .map((declarator) => ({
        node: declarator,
        name: declarator.id.name,
        isExportedInline: isExportDeclaration,
      }))
  }
  return []
}

/** Reports a function at the top level of a module, except a factory. */
export default {
  meta: {
    type: 'suggestion',
    schema: [
      {
        type: 'object',
        properties: { allowBlockBuilders: { type: 'boolean' } },
        additionalProperties: false,
      },
    ],
    messages: {
      method:
        'Use a class method. Top-level factories must be exported and start with `create` or `make` followed by a capital letter. The SDK also allows exported block builders named after their folder in camelCase.',
    },
  },
  create(context) {
    const allowBlockBuilders = context.options[0]?.allowBlockBuilders === true
    const builderName = allowBlockBuilders ? blockBuilderName(context.filename) : undefined

    return {
      Program(program) {
        const exportedNames = new Set()
        for (const statement of program.body) {
          if (statement.type === 'ExportNamedDeclaration' && !statement.source) {
            for (const specifier of statement.specifiers) {
              exportedNames.add(specifier.local.name)
            }
          }
          if (
            statement.type === 'ExportDefaultDeclaration' &&
            statement.declaration.type === 'Identifier'
          ) {
            exportedNames.add(statement.declaration.name)
          }
        }

        for (const statement of program.body) {
          for (const fn of topLevelFunctions(statement)) {
            const isExported = fn.isExportedInline || exportedNames.has(fn.name)
            const isFactory =
              fn.name !== undefined && (FACTORY_NAME.test(fn.name) || fn.name === builderName)
            if (!(isExported && isFactory)) {
              context.report({ node: fn.node, messageId: 'method' })
            }
          }
        }
      },
    }
  },
}
