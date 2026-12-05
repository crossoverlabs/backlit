import type { ReactNode } from 'react'
import type { Node } from '@usebacklit/protocol'
import { useNavigate } from 'react-router' // expect: no-restricted-imports
import type { ButtonProps } from '@usebacklit/design-system' // expect: no-restricted-imports
import { useLink, type LinkComponent } from './link_context.tsx'

export function useAction(node: Node) {
  const Link = useLink()
  const navigate = useNavigate()
  return {
    label: node.kind,
    href: window.location.href, // expect: no-restricted-globals
    load: () => fetch('/x'), // expect: no-restricted-globals
    navigate,
    button: undefined as ButtonProps | undefined,
    Link,
  }
}

export function ActionProvider({ children, link: Link }: { children: ReactNode; link: LinkComponent }) {
  return (
    <>
      <Link href="/x">{children}</Link>
      <div>{children}</div> {/* expect: backlit/no-markup */}
      <Link href="/y" className="x">{children}</Link> {/* expect: backlit/no-markup */}
    </>
  )
}
