import { configClient } from '@backlit/eslint-config/client'

/*
 * The root is pinned rather than inferred. An editor runs one ESLint process for
 * the whole workspace, and from there the parser can see a candidate root in
 * every package and cannot choose between them. On the command line each package
 * is linted from its own directory, so the ambiguity never surfaces and the
 * failure looks like an editor-only problem.
 */
export default configClient({
  languageOptions: {
    parserOptions: { tsconfigRootDir: import.meta.dirname },
  },
})
