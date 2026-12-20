/** The name of a component: a capital letter first. */
const COMPONENT_NAME = /^[A-Z]/

/** The function expressions that a `const` can hold. */
const FUNCTION_EXPRESSIONS = new Set(['ArrowFunctionExpression', 'FunctionExpression'])

/**
 * Collect the component names declared by a top-level function or variable
 * declaration (ignoring hooks, factories, and non-function constants).
 */
function componentDeclarations(declaration) {
  if (!declaration) {
    return []
  }
  if (declaration.type === 'FunctionDeclaration') {
    const name = declaration.id?.name ?? ''
    return COMPONENT_NAME.test(name) ? [{ node: declaration, name }] : []
  }
  if (declaration.type === 'VariableDeclaration') {
    return declaration.declarations
      .filter(
        (declarator) =>
          declarator.id.type === 'Identifier' &&
          COMPONENT_NAME.test(declarator.id.name) &&
          FUNCTION_EXPRESSIONS.has(declarator.init?.type)
      )
      .map((declarator) => ({ node: declarator, name: declarator.id.name }))
  }
  return []
}

/**
 * Reports a second exported React component in the same file. Private
 * sub-components may be co-located in the file that uses them.
 */
export default {
  meta: {
    type: 'suggestion',
    messages: {
      multiple:
        'Export only one React component per file. Move `{{name}}` to its own file, or keep it private if only this file uses it.',
    },
  },
  create(context) {
    return {
      Program(program) {
        const localComponents = new Set()
        for (const statement of program.body) {
          for (const entry of componentDeclarations(statement)) {
            localComponents.add(entry.name)
          }
        }

        const exported = []
        for (const statement of program.body) {
          if (statement.type === 'ExportNamedDeclaration') {
            if (statement.declaration) {
              exported.push(...componentDeclarations(statement.declaration))
            } else if (!statement.source) {
              for (const specifier of statement.specifiers) {
                const localName = specifier.local?.name
                if (localName && localComponents.has(localName)) {
                  exported.push({ node: specifier, name: localName })
                }
              }
            }
          } else if (statement.type === 'ExportDefaultDeclaration') {
            exported.push(...componentDeclarations(statement.declaration))
          }
        }

        for (const extra of exported.slice(1)) {
          context.report({
            node: extra.node,
            messageId: 'multiple',
            data: { name: extra.name },
          })
        }
      },
    }
  },
}
