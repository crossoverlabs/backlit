import {
  BlocksFactory,
  TO_NODE,
  type Block,
  type BlockBuilderContract,
  type Context,
  type Tone,
} from '@usebacklit/sdk'

import type { NoteBlock } from './protocol.ts'

export type NoteOptions = {
  body?: string
  tone?: Tone
  children?: BlockBuilderContract[]
}

/** Builds a custom `note` block with optional nested child blocks. */
export class NoteBuilder implements BlockBuilderContract<NoteBlock> {
  #title: string
  #options: NoteOptions

  constructor(title: string, options: NoteOptions = {}) {
    this.#title = title
    this.#options = { ...options }
  }

  clone(): NoteBuilder {
    return new NoteBuilder(this.#title, {
      ...this.#options,
      ...(this.#options.children !== undefined && { children: [...this.#options.children] }),
    })
  }

  async [TO_NODE](ctx: Context): Promise<NoteBlock> {
    if (this.#title.trim() === '') {
      ctx.reportDefect('Note block has an empty title')
    }

    const { body, tone, children } = this.#options
    const content: Block[] = []
    if (children !== undefined) {
      for (const child of children) {
        content.push(await child[TO_NODE](ctx))
      }
    }

    return {
      kind: 'note',
      title: this.#title,
      ...(body !== undefined && { body }),
      ...(tone !== undefined && { tone }),
      ...(content.length > 0 && { slots: { content } }),
    }
  }
}

declare module '@usebacklit/sdk' {
  interface BlocksFactory {
    note(title: string, options?: NoteOptions): NoteBuilder
  }
}

BlocksFactory.macro('note', function (title, options) {
  return new NoteBuilder(title, options)
})
