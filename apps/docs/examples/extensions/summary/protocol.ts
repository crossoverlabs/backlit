import type {} from '@backlit/contract'
// [!code highlight]
declare module '@backlit/contract' {
  interface FieldRoleRegistry {
    summary: { text: 'excerpt' }
  }
}
