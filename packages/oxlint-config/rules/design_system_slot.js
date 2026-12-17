/** A component name starts with a capital letter. */
const COMPONENT_NAME = /^[A-Z]/

/** The JSX elements that a function returns at its root, through `?:`, `&&` and `||`. */
function rootElements(expression) {
  if (!expression) {
    return []
  }
  switch (expression.type) {
    case 'JSXElement':
    case 'JSXFragment':
      return [expression]
    case 'ConditionalExpression':
      return [...rootElements(expression.consequent), ...rootElements(expression.alternate)]
    case 'LogicalExpression':
      return [...rootElements(expression.left), ...rootElements(expression.right)]
    default:
      return []
  }
}

/** The `return` statements of a function body, without those of nested functions. */
function returnStatements(node) {
  const returnsInBody = []
  const walk = (current) => {
    if (!current || typeof current.type !== 'string') {
      return
    }
    if (current.type === 'ReturnStatement') {
      returnsInBody.push(current)
      return
    }
    if (current.type.includes('Function') || current.type === 'ClassBody') {
      return
    }
    for (const [key, value] of Object.entries(current)) {
      if (key === 'parent') {
        continue
      }
      if (Array.isArray(value)) {
        value.forEach(walk)
      } else if (value && typeof value === 'object') {
        walk(value)
      }
    }
  }
  node.body.forEach(walk)
  return returnsInBody
}

/** The JSX elements at the root of what a component returns. */
function returnedElements(fn) {
  if (fn.body.type !== 'BlockStatement') {
    return rootElements(fn.body)
  }
  return returnStatements(fn.body).flatMap((statement) => rootElements(statement.argument))
}

/** The exported components of a module, as function nodes. */
function exportedComponents(program) {
  const components = []
  const add = (name, fn) => {
    if (
      fn &&
      COMPONENT_NAME.test(name ?? '') &&
      ['FunctionDeclaration', 'ArrowFunctionExpression', 'FunctionExpression'].includes(fn.type)
    ) {
      components.push(fn)
    }
  }
  const locals = new Map()
  for (const statement of program.body) {
    const node =
      statement.type === 'ExportNamedDeclaration' || statement.type === 'ExportDefaultDeclaration'
        ? statement.declaration
        : statement
    if (node?.type === 'FunctionDeclaration' && node.id) {
      locals.set(node.id.name, node)
    }
    if (node?.type === 'VariableDeclaration') {
      for (const declarator of node.declarations) {
        if (declarator.id.type === 'Identifier') {
          locals.set(declarator.id.name, declarator.init)
        }
      }
    }
  }
  for (const statement of program.body) {
    if (statement.type === 'ExportNamedDeclaration') {
      if (statement.declaration?.type === 'FunctionDeclaration') {
        add(statement.declaration.id?.name, statement.declaration)
      }
      if (statement.declaration?.type === 'VariableDeclaration') {
        for (const declarator of statement.declaration.declarations) {
          add(declarator.id.name, declarator.init)
        }
      }
      if (!statement.source) {
        for (const specifier of statement.specifiers) {
          add(specifier.local.name, locals.get(specifier.local.name))
        }
      }
    }
    if (statement.type === 'ExportDefaultDeclaration') {
      const declaration = statement.declaration
      if (declaration.type === 'Identifier') {
        add(declaration.name, locals.get(declaration.name))
      } else {
        add(declaration.id?.name ?? 'Default', declaration)
      }
    }
  }
  return components
}

/** Tells whether a JSX element writes `data-slot`. */
function hasSlot(element) {
  return (
    element.type === 'JSXElement' &&
    element.openingElement.attributes.some(
      (attribute) =>
        attribute.type === 'JSXAttribute' &&
        attribute.name.type === 'JSXIdentifier' &&
        attribute.name.name === 'data-slot'
    )
  )
}

/** Reports an exported component whose root JSX element has no `data-slot`. */
export default {
  meta: {
    type: 'problem',
    messages: {
      slot: 'Each part of a `design-system` component writes `data-slot`, so a theme can target it.',
    },
  },
  create(context) {
    return {
      Program(program) {
        for (const component of exportedComponents(program)) {
          for (const element of returnedElements(component)) {
            if (!hasSlot(element)) {
              context.report({
                node: element.type === 'JSXElement' ? element.openingElement : element,
                messageId: 'slot',
              })
            }
          }
        }
      },
    }
  },
}
