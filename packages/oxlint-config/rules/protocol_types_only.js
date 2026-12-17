/** Interface and type alias declarations. */
const TYPE_DECLARATIONS = new Set(['TSInterfaceDeclaration', 'TSTypeAliasDeclaration'])

/** Check whether the statement declares, imports or exports only types. */
function isTypeOnly(node) {
  switch (node.type) {
    case 'TSInterfaceDeclaration':
    case 'TSTypeAliasDeclaration':
      return true
    case 'ImportDeclaration':
      return node.importKind === 'type'
    case 'ExportAllDeclaration':
      return node.exportKind === 'type'
    case 'ExportNamedDeclaration':
      return node.declaration
        ? TYPE_DECLARATIONS.has(node.declaration.type)
        : node.exportKind === 'type'
    default:
      return false
  }
}

/** Allow interfaces, type aliases, `import type` and `export type` in `protocol`. */
export default {
  meta: {
    type: 'problem',
    messages: {
      runtime:
        'Use only type declarations and type-only imports and exports in `protocol`. Move runtime code to the package that uses it.',
    },
  },
  create(context) {
    return {
      Program(program) {
        for (const node of program.body) {
          if (!isTypeOnly(node)) {
            context.report({ node, messageId: 'runtime' })
          }
        }
      },
    }
  },
}
