import { createContext, use, type ComponentType, type ReactNode } from 'react'

export type LinkComponent = ComponentType<{ href: string; className?: string; children: ReactNode }>

const LinkContext = createContext<LinkComponent | null>(null)

export function useLink() {
  const Link = use(LinkContext)
  if (!Link) {
    throw new TypeError('missing')
  }
  return Link
}
