import { configPkg } from '@backlit/eslint-config/server'

export default configPkg({
  languageOptions: {
    parserOptions: { tsconfigRootDir: import.meta.dirname },
  },
})
