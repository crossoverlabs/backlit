import globals from "globals";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import eslintReact from "@eslint-react/eslint-plugin";

import { GLOBAL_IGNORE_LIST, PLUGINS_LIST, RULES_LIST } from "./server.js";

/**
 * The base React config. Not type-checked: the server config builds on
 * tseslint.configs.base, which has no type information, so the type-aware
 * variant of this preset would fail to run.
 */
const reactPreset = eslintReact.configs["recommended-typescript"];

/**
 * Default list of files to include. Extends the server list with TSX,
 * which would otherwise go unlinted entirely.
 */
export const CLIENT_INCLUDE_LIST = ["**/*.ts", "**/*.tsx"];

/**
 * Default set of plugins to apply to the config
 */
export const CLIENT_PLUGINS_LIST = {
  ...PLUGINS_LIST,
  ...reactPreset.plugins,
  "react-hooks": reactHooks,
};

/**
 * The React team's preset, including the React Compiler rules
 * (purity, immutability, refs, set-state-in-effect, and friends).
 */
const hooksPreset = reactHooks.configs.recommended;

/**
 * Both plugins implement most of the same rules under matching names
 * (@eslint-react/purity vs react-hooks/purity, and so on). Left alone they
 * would report every violation twice, so @eslint-react's twin is switched off
 * wherever the React team ships its own version.
 *
 * Derived rather than hard-coded: a fixed list would silently start
 * double-reporting as soon as either plugin adds a rule.
 */
const SUPERSEDED_BY_REACT_HOOKS = Object.fromEntries(
  Object.keys(hooksPreset.rules)
    .map((rule) => `@eslint-react/${rule.split("/").pop()}`)
    .filter((rule) => rule in reactPreset.rules)
    .map((rule) => [rule, "off"]),
);

/**
 * Default list of rules to apply
 */
export const CLIENT_RULES_LIST = {
  ...RULES_LIST,
  ...reactPreset.rules,
  ...SUPERSEDED_BY_REACT_HOOKS,
  ...hooksPreset.rules,
};

/**
 * Configures ESLint to use an opinionated config tailored for
 * a React codebase.
 *
 * You may pass additional config blocks as multiple
 * arguments to this function.
 *
 * @example
 * ```js
 * configClient()
 *
 * configClient({
 *   files: CLIENT_INCLUDE_LIST,
 *   rules: {
 *   }
 * })
 * ```
 */
export function configClient(...configBlocksToMerge) {
  return tseslint.config(
    { ignores: GLOBAL_IGNORE_LIST },
    tseslint.configs.base,
    { name: "Plugins list", plugins: CLIENT_PLUGINS_LIST },
    {
      name: "Client defaults",
      files: CLIENT_INCLUDE_LIST,
      languageOptions: { globals: globals.browser },
      settings: reactPreset.settings,
      rules: CLIENT_RULES_LIST,
    },
    ...configBlocksToMerge,
  );
}
