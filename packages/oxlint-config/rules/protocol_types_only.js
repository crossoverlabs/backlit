/** The declarations that hold only types. */
const TYPE_DECLARATIONS = new Set(['TSInterfaceDeclaration', 'TSTypeAliasDeclaration'])

/** Tells whether a top-level statement of `protocol` holds only types. */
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

/** Reports each top-level statement of `protocol` that makes runtime code. */
export default {
  meta: {
    type: 'problem',
    messages: {
      runtime: '`protocol` holds only types. Move runtime code to the package that uses it.',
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
