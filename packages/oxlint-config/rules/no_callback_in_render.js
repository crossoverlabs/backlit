/** The name of a component: a capital letter first. */
const COMPONENT_NAME = /^[A-Z]/

/** The name of a callback: `on`, then a capital letter, such as `onChange` or `onDefect`. */
const CALLBACK_NAME = /^on[A-Z]/

/** The nodes that start a function. A call inside one runs later, in a handler or an effect. */
const FUNCTION_NODES = new Set([
  'ArrowFunctionExpression',
  'FunctionExpression',
  'FunctionDeclaration',
])

/** The component that a top-level statement declares, or `undefined`. */
function componentOf(statement) {
  const node =
    statement.type === 'ExportNamedDeclaration' || statement.type === 'ExportDefaultDeclaration'
      ? statement.declaration
      : statement
  if (node?.type === 'FunctionDeclaration' && COMPONENT_NAME.test(node.id?.name ?? '')) {
    return node
  }
  if (node?.type === 'VariableDeclaration') {
    const declarator = node.declarations.find(
      (item) =>
        item.id.type === 'Identifier' &&
        COMPONENT_NAME.test(item.id.name) &&
        FUNCTION_NODES.has(item.init?.type)
    )
    return declarator?.init
  }
  return undefined
}

/** The name of the callback that a call calls: `onDefect(…)` or `props.onChange(…)`. */
function calleeName(call) {
  if (call.callee.type === 'Identifier') {
    return call.callee.name
  }
  if (call.callee.type === 'MemberExpression' && call.callee.property.type === 'Identifier') {
    return call.callee.property.name
  }
  return undefined
}

/**
 * Reports a call to a callback, such as `onDefect(…)`, in the body of a
 * component, outside a handler or an effect. The call runs on each render.
 */
export default {
  meta: {
    type: 'problem',
    messages: {
      render:
        'Do not call `{{name}}` while the component renders. Call it in an event handler or in an effect. See the `component-design` skill.',
    },
  },
  create(context) {
    return {
      Program(program) {
        for (const statement of program.body) {
          const component = componentOf(statement)
          if (!component?.body) {
            continue
          }
          const visit = (node, nested) => {
            if (!node || typeof node.type !== 'string') {
              return
            }
            if (node !== component && FUNCTION_NODES.has(node.type)) {
              return
            }
            if (node.type === 'CallExpression' && !nested) {
              const name = calleeName(node)
              if (name !== undefined && CALLBACK_NAME.test(name)) {
                context.report({ node, messageId: 'render', data: { name } })
              }
            }
            for (const [key, value] of Object.entries(node)) {
              if (key === 'parent') {
                continue
              }
              if (Array.isArray(value)) {
                value.forEach((child) => visit(child, nested))
              } else if (value && typeof value.type === 'string') {
                visit(value, nested)
              }
            }
          }
          visit(component, false)
        }
      },
    }
  },
}
