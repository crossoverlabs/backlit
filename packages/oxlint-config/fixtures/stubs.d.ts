/** Types for the imports of the client fixtures, so that type-aware rules see no `any`. */

declare module '@backlit/protocol' {
  export interface Node {
    kind: string
  }
}

declare module '@backlit/ui-core' {
  export function useAction(node: import('@backlit/protocol').Node): { label: string }
}

declare module '@backlit/design-system' {
  export interface ButtonProps {
    className?: string
    children?: import('react').ReactNode
  }
  export function Button(props: ButtonProps): import('react').ReactNode
}

declare module '@backlit/foundation' {
  export function createRouter(): void
}

declare module 'react-router' {
  export function useNavigate(): (to: string) => void
}

declare module 'vitest' {
  interface TestFunction {
    (name: string, fn: () => Promise<void>): void
    only(name: string, fn: () => Promise<void>): void
  }
  interface Expect {
    (value: unknown): { toBeTruthy(): void }
    element(value: unknown): { toBeVisible(): Promise<void> }
  }
  export const test: TestFunction
  export const expect: Expect
}

declare module 'vitest-browser-react' {
  export function render(node: import('react').ReactNode): Promise<{
    container: HTMLElement
    baseElement: HTMLElement
    getByRole(role: string): unknown
  }>
}

declare module '@testing-library/react' {
  export const screen: unknown
}
