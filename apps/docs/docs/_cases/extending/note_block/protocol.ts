import type { Slot, Tone } from '@usebacklit/protocol'

export type NoteBlock = {
  kind: 'note'
  title: string
  body?: string
  tone?: Tone
  slots?: {
    content?: Slot
  }
}

declare module '@usebacklit/protocol' {
  interface Blocks {
    note: NoteBlock
  }
}
