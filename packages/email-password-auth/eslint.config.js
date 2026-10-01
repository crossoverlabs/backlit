import { configPkg } from '@backlit/eslint-config/server'

/*
 * The root is pinned rather than inferred. An editor runs one ESLint process for
 * the whole workspace, and from there the parser can see a candidate root in
 * every package and cannot choose between them.
 */
export default configPkg({
  languageOptions: {
    parserOptions: { tsconfigRootDir: import.meta.dirname },
  },
})
