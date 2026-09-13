import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema/main.ts',
  out: './drizzle',
  casing: 'snake_case',
})
