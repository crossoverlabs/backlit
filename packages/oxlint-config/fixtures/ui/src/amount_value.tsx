import { useEffect } from 'react'
import { useBacklit } from '@usebacklit/ui-core'

export function AmountValue({ value, onShow }: { value: unknown; onShow: () => void }) {
  const { onDefect } = useBacklit()
  if (typeof value !== 'number') {
    onDefect({ message: 'not a number' }) // expect: backlit/no-callback-in-render
  }
  onShow() // expect: backlit/no-callback-in-render
  useEffect(() => {
    onDefect({ message: 'once' })
  }, [onDefect])
  return <button type="button" onClick={() => onShow()}>{formatAmount(value)}</button>
}

function AmountHint() {
  return <span />
}

export function AmountDetail() { // expect: backlit/one-exported-component
  return <AmountHint />
}

function formatAmount(value: unknown) { // expect: backlit/no-helper-functions
  return String(value)
}

export function useAmount() {
  return useBacklit()
}

export function createAmountScale() {
  return 1
}
