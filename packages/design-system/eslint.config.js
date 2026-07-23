import { configClient } from '@backlit/eslint-config/client'

/*
 * The root is pinned rather than inferred. An editor runs one ESLint process for
 * the whole workspace, and from there the parser can see a candidate root in
 * every package and cannot choose between them. On the command line each package
 * is linted from its own directory, so the ambiguity never surfaces and the
 * failure looks like an editor-only problem.
 */
export default configClient(
  {
    languageOptions: {
      parserOptions: { tsconfigRootDir: import.meta.dirname },
    },
  },
  {
    /*
     * coss components are copied verbatim from coss ui (see ADR 0040); they are
     * vendored, not authored here, so the repo's authored-code conventions do
     * not apply to them. Prettier still formats them; only the style/idiom rules
     * that fight coss's own code are relaxed. This whole package is that coss
     * layer ([[0047]]), so the exemption covers its components and hooks.
     */
    name: 'Vendored coss components',
    files: ['src/components/ui/**', 'src/hooks/**'],
    rules: {
      '@typescript-eslint/naming-convention': 'off',
      '@typescript-eslint/no-shadow': 'off',
      '@unicorn/filename-case': 'off',
      'eqeqeq': 'off',
      'react-hooks/purity': 'off',
      '@eslint-react/no-use-context': 'off',
      '@eslint-react/use-state': 'off',
      '@eslint-react/no-context-provider': 'off',
    },
  }
)
