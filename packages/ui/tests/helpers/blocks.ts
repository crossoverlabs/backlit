import type { Slot as SlotNodes } from '@usebacklit/protocol'

declare module '@usebacklit/protocol' {
  interface Blocks {
    note: { kind: 'note'; id?: string; title: string }
    row: { kind: 'row'; slots: { content: SlotNodes } }
    card: { kind: 'card'; title: string; slots: { content: SlotNodes } }
    editor: { kind: 'editor'; label: string; initialValue: string }
    navLink: { kind: 'navLink'; label: string; to: string }
  }
}
