/** The name of a component: a capital letter first. */
const COMPONENT_NAME = /^[A-Z]/

/** The name of a hook: `use`, then a capital letter. */
const HOOK_NAME = /^use[A-Z]/

/** The name of a factory: `create` or `make`, then a capital letter. */
const FACTORY_NAME = /^(?:create|make)[A-Z]/

/** The function expressions that a `const` can hold. */
const FUNCTION_EXPRESSIONS = new Set(['ArrowFunctionExpression', 'FunctionExpression'])

/** The functions that a top-level statement declares. */
function topLevelFunctions(statement) {
  const node =
    statement.type === 'ExportNamedDeclaration' || statement.type === 'ExportDefaultDeclaration'
      ? statement.declaration
      : statement
  if (!node) {
    return []
  }
  if (['FunctionDeclaration', 'TSDeclareFunction'].includes(node.type)) {
    return [{ node, name: node.id?.name }]
  }
  if (node.type === 'VariableDeclaration') {
    return node.declarations
      .filter(
        (declarator) =>
          declarator.id.type === 'Identifier' && FUNCTION_EXPRESSIONS.has(declarator.init?.type)
      )
      .map((declarator) => ({ node: declarator, name: declarator.id.name }))
  }
  return []
}

/**
 * Reports a function at the top level of a module that is not a component, a
 * hook or a factory. Such a function is a helper: its steps belong to the
 * component that uses them, or to a domain object.
 */
export default {
  meta: {
    type: 'suggestion',
    messages: {
      helper:
        'Only a component, a hook (`use…`) or a factory (`create…`, `make…`) can be a top-level function. Put this step in the component that uses it, or in a domain object. See the `ui-component-design` skill.',
    },
  },
  create(context) {
    return {
      Program(program) {
        for (const statement of program.body) {
          for (const fn of topLevelFunctions(statement)) {
            const name = fn.name ?? ''
            if (!COMPONENT_NAME.test(name) && !HOOK_NAME.test(name) && !FACTORY_NAME.test(name)) {
              context.report({ node: fn.node, messageId: 'helper' })
            }
          }
        }
      },
    }
  },
}
