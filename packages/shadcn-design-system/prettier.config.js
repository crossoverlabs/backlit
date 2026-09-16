import adonisConfig from '@adonisjs/prettier-config'

export default {
  ...adonisConfig,
  plugins: ['prettier-plugin-tailwindcss'],
  tailwindStylesheet: './src/index.css',
  tailwindFunctions: ['cn', 'cva'],
}
