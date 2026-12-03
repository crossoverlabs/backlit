import type { ComponentProps } from 'react'

export function Button(props: ComponentProps<'button'>) {
  return <button data-slot="button" type="button" className="cn-button" {...props} />
}

export function ButtonGroup({ children }: { children: React.ReactNode }) {
  return <div className="cn-button-group">{children}</div> // expect: backlit/design-system-slot
}

export const ButtonIcon = ({ on }: { on: boolean }) =>
  on ? <span data-slot="button-icon" /> : <i /> // expect: backlit/design-system-slot

export const ButtonEmpty = () => <></> // expect: backlit/design-system-slot, react/jsx-no-useless-fragment

function ButtonText() {
  return <span /> // expect: backlit/design-system-slot
}

export { ButtonText }
