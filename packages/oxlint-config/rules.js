/**
 * The rules of the old ESLint config, ported to oxlint. A rule named
 * `@eslint-react/<name>` comes from the original plugin, which oxlint loads as a
 * JS plugin. The other rules are native. See the README for the rules that
 * have no port.
 */

/** The rules of the server preset. The client preset uses them too. */
export const SERVER_RULES = {
  "eqeqeq": [
    "error",
    "always"
  ],
  "no-array-constructor": "error",
  "no-caller": "error",
  "no-cond-assign": [
    "error",
    "except-parens"
  ],
  "no-constant-condition": [
    "error",
    {
      "checkLoops": "allExceptWhileTrue"
    }
  ],
  "no-control-regex": "error",
  "no-debugger": "error",
  "no-duplicate-case": "error",
  "no-eval": [
    "error",
    {
      "allowIndirect": false
    }
  ],
  "no-ex-assign": "error",
  "no-extra-boolean-cast": [
    "error",
    {}
  ],
  "no-fallthrough": [
    "error",
    {
      "allowEmptyCase": false,
      "reportUnusedFallthroughComment": false
    }
  ],
  "no-inner-declarations": [
    "error",
    "functions",
    {
      "blockScopedFunctions": "allow"
    }
  ],
  "no-invalid-regexp": [
    "error",
    {
      "allowConstructorFlags": [
        "u",
        "y"
      ]
    }
  ],
  "no-irregular-whitespace": [
    "error",
    {
      "skipComments": false,
      "skipJSXText": false,
      "skipRegExps": false,
      "skipStrings": true,
      "skipTemplates": false
    }
  ],
  "no-new-wrappers": "error",
  "no-proto": "error",
  "no-regex-spaces": "error",
  "no-self-assign": [
    "error",
    {
      "props": true
    }
  ],
  "no-self-compare": "error",
  "no-sparse-arrays": "error",
  "no-this-before-super": "error",
  "no-unreachable": "error",
  "no-unsafe-finally": "error",
  "no-unsafe-negation": [
    "error",
    {
      "enforceForOrderingRelations": false
    }
  ],
  "no-with": "error",
  "one-var": [
    "error",
    "never"
  ],
  "use-isnan": [
    "error",
    {
      "enforceForIndexOf": false,
      "enforceForSwitchCase": true
    }
  ],
  "valid-typeof": [
    "error",
    {
      "requireStringLiterals": true
    }
  ],
  "typescript/consistent-type-imports": [
    "error",
    {
      "fixStyle": "inline-type-imports",
      "disallowTypeAnnotations": false
    }
  ],
  "no-shadow": "error",
  "unicorn/prefer-module": "error",
  "unicorn/prefer-node-protocol": "error",
  "unicorn/filename-case": [
    "error",
    {
      "case": "snakeCase"
    }
  ],
  "unicorn/no-await-expression-member": "error",
  "unicorn/no-instanceof-builtins": [
    "error",
    {
      "useErrorIsError": false,
      "strategy": "loose",
      "include": [],
      "exclude": []
    }
  ],
  "unicorn/prefer-number-properties": [
    "error",
    {
      "checkInfinity": false,
      "checkNaN": false
    }
  ]
}

/** The rules that the client preset adds to the server rules. */
export const CLIENT_RULES = {
  "no-var": "error",
  "prefer-const": [
    "error",
    {
      "destructuring": "any",
      "ignoreReadBeforeAssign": false
    }
  ],
  "prefer-rest-params": "error",
  "prefer-spread": "error",
  "typescript/await-thenable": "error",
  "typescript/ban-ts-comment": [
    "error",
    {
      "minimumDescriptionLength": 10
    }
  ],
  "typescript/no-array-delete": "error",
  "typescript/no-base-to-string": "error",
  "typescript/no-confusing-void-expression": [
    "error",
    {
      "ignoreArrowShorthand": true
    }
  ],
  "typescript/no-deprecated": "error",
  "typescript/no-duplicate-enum-values": "error",
  "typescript/no-duplicate-type-constituents": "error",
  "typescript/no-dynamic-delete": "error",
  "typescript/no-empty-object-type": "error",
  "typescript/no-explicit-any": "error",
  "typescript/no-extra-non-null-assertion": "error",
  "typescript/no-extraneous-class": "error",
  "typescript/no-floating-promises": "error",
  "typescript/no-for-in-array": "error",
  "typescript/no-implied-eval": "error",
  "typescript/no-invalid-void-type": "error",
  "typescript/no-meaningless-void-operator": "error",
  "typescript/no-misused-new": "error",
  "typescript/no-misused-promises": "error",
  "typescript/no-misused-spread": "error",
  "typescript/no-mixed-enums": "error",
  "typescript/no-namespace": "error",
  "typescript/no-non-null-asserted-nullish-coalescing": "error",
  "typescript/no-non-null-asserted-optional-chain": "error",
  "typescript/no-non-null-assertion": "error",
  "typescript/no-redundant-type-constituents": "error",
  "typescript/no-require-imports": "error",
  "typescript/no-this-alias": "error",
  "typescript/no-unnecessary-boolean-literal-compare": "error",
  "typescript/no-unnecessary-condition": "error",
  "typescript/no-unnecessary-template-expression": "error",
  "typescript/no-unnecessary-type-arguments": "error",
  "typescript/no-unnecessary-type-assertion": "error",
  "typescript/no-unnecessary-type-constraint": "error",
  "typescript/no-unnecessary-type-conversion": "error",
  "typescript/no-unnecessary-type-parameters": "error",
  "typescript/no-unsafe-argument": "error",
  "typescript/no-unsafe-assignment": "error",
  "typescript/no-unsafe-call": "error",
  "typescript/no-unsafe-declaration-merging": "error",
  "typescript/no-unsafe-enum-comparison": "error",
  "typescript/no-unsafe-function-type": "error",
  "typescript/no-unsafe-member-access": "error",
  "typescript/no-unsafe-return": "error",
  "typescript/no-unsafe-unary-minus": "error",
  "no-unused-expressions": [
    "error",
    {
      "allowShortCircuit": false,
      "allowTaggedTemplates": false,
      "allowTernary": false
    }
  ],
  "no-unused-vars": "error",
  "no-useless-constructor": "error",
  "typescript/no-useless-default-assignment": "error",
  "typescript/no-wrapper-object-types": "error",
  "typescript/only-throw-error": "error",
  "typescript/prefer-as-const": "error",
  "typescript/prefer-literal-enum-member": "error",
  "typescript/prefer-namespace-keyword": "error",
  "typescript/prefer-promise-reject-errors": "error",
  "typescript/prefer-reduce-type-parameter": "error",
  "typescript/prefer-return-this-type": "error",
  "typescript/related-getter-setter-pairs": "error",
  "typescript/require-await": "error",
  "typescript/restrict-plus-operands": [
    "error",
    {
      "allowAny": false,
      "allowBoolean": false,
      "allowNullish": false,
      "allowNumberAndString": false,
      "allowRegExp": false
    }
  ],
  "typescript/restrict-template-expressions": [
    "error",
    {
      "allowNumber": true,
      "allowBoolean": true
    }
  ],
  "typescript/return-await": [
    "error",
    "error-handling-correctness-only"
  ],
  "typescript/triple-slash-reference": "error",
  "typescript/unbound-method": "error",
  "typescript/unified-signatures": "error",
  "typescript/use-unknown-in-catch-callback-variable": "error",
  "react/no-array-index-key": "error",
  "react/no-react-children": "error",
  "react/no-clone-element": "error",
  "react/no-unsafe": [
    "error",
    {
      "checkAliases": true
    }
  ],
  "react/no-direct-mutation-state": "error",
  "react/jsx-key": "error",
  "react/no-did-mount-set-state": "error",
  "react/no-did-update-set-state": "error",
  "react/no-will-update-set-state": "error",
  "react/no-children-prop": "error",
  "react/jsx-no-comment-textnodes": "error",
  "react/no-namespace": "error",
  "react/no-danger": "error",
  "react/no-danger-with-children": "error",
  "react/no-find-dom-node": "error",
  "react/no-render-return-value": "error",
  "react/jsx-no-script-url": "error",
  "react/iframe-missing-sandbox": "error",
  "react/void-dom-elements-no-children": "error",
  "react/prefer-function-component": "error",
  "react/no-object-type-as-default-prop": "error",
  "react/jsx-no-useless-fragment": [
    "error",
    {
      "allowExpressions": true
    }
  ],
  "react/button-has-type": "error",
  "react/jsx-no-target-blank": "error",
  "react/rules-of-hooks": "error",
  "react/exhaustive-deps": "error",
  "react/static-components": "error",
  "react/use-memo": "error",
  "react/preserve-manual-memoization": "error",
  "react/incompatible-library": "error",
  "react/immutability": "error",
  "react/globals": "error",
  "react/refs": "error",
  "react/set-state-in-effect": "error",
  "react/error-boundaries": "error",
  "react/purity": "error",
  "react/set-state-in-render": "error",
  "react/unsupported-syntax": "error",
  "react/no-deriving-state-in-effects": "error",
  "@eslint-react/no-access-state-in-setstate": "error",
  "@eslint-react/no-context-provider": "error",
  "@eslint-react/no-create-ref": "error",
  "@eslint-react/no-forward-ref": "error",
  "@eslint-react/no-nested-lazy-component-declarations": "error",
  "@eslint-react/no-unnecessary-use-prefix": "error",
  "@eslint-react/no-unused-class-component-members": "error",
  "@eslint-react/no-use-context": "error",
  "@eslint-react/jsx-no-children-prop-with-children": "error",
  "@eslint-react/jsx-no-key-after-spread": "error",
  "@eslint-react/jsx-no-leaked-dollar": "error",
  "@eslint-react/jsx-no-leaked-semicolon": "error",
  "@eslint-react/rsc-function-definition": "error",
  "@eslint-react/dom-no-flush-sync": "error",
  "@eslint-react/dom-no-hydrate": "error",
  "@eslint-react/dom-no-render": "error",
  "@eslint-react/dom-no-use-form-state": "error",
  "@eslint-react/web-api-no-leaked-event-listener": "error",
  "@eslint-react/web-api-no-leaked-fetch": "error",
  "@eslint-react/web-api-no-leaked-intersection-observer": "error",
  "@eslint-react/web-api-no-leaked-interval": "error",
  "@eslint-react/web-api-no-leaked-resize-observer": "error",
  "@eslint-react/web-api-no-leaked-timeout": "error",
  "@eslint-react/naming-convention-context-name": "error",
  "@eslint-react/naming-convention-id-name": "error",
  "@eslint-react/naming-convention-ref-name": "error",
  "@eslint-react/no-misused-capture-owner-stack": "error",
  "@eslint-react/no-leaked-conditional-rendering": "error",
  "@eslint-react/no-unused-props": "error",
  "@eslint-react/use-state": "error",
  "@eslint-react/no-nested-component-definitions": "error",
  "@eslint-react/no-unstable-context-value": "error"
}
