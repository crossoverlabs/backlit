import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState, type ComponentProps } from 'react'
import { fn } from 'storybook/test'

import { Field, FieldDescription, FieldLabel } from '../components/ui/field.tsx'
import { MarkdownEditor } from '../components/ui/markdown_editor.tsx'

const sample = `# Release 2.4

The editor is a textarea. You type **markdown** and you see the marks.

- The value is the markdown text
- There is no second mode
- A list continues by itself

> A quote keeps its own colour.

Read the \`getValue()\` method for the text.
`

/**
 * Holds the markdown for a story. The editor is always controlled, so
 * something above it must keep the text.
 *
 * The options are read once, when the editor is built. The key carries them,
 * so a change in the Storybook controls draws a new editor and the change
 * takes effect.
 */
function Sample({
  initial,
  onValueChange,
  ...props
}: Omit<ComponentProps<typeof MarkdownEditor>, 'value' | 'onValueChange'> & {
  initial?: string | undefined
  onValueChange?: ((value: string) => void) | undefined
}) {
  const [value, setValue] = useState(initial ?? '')

  return (
    <MarkdownEditor
      key={[props.placeholder, props.autoResize, props.minHeight, props.maxHeight].join('|')}
      {...props}
      value={value}
      onValueChange={(next) => {
        setValue(next)
        onValueChange?.(next)
      }}
    />
  )
}

const meta = {
  title: 'UI/Markdown Editor',
  component: MarkdownEditor,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  args: {
    'value': sample,
    'onValueChange': fn(),
    'aria-label': 'Release notes',
    'autoResize': true,
    'minHeight': '12rem',
  },
  decorators: [
    (Story) => (
      <div className="w-[36rem] max-w-full">
        <Story />
      </div>
    ),
  ],
  render: function Render(args) {
    const [value, setValue] = useState(args.value)

    return (
      <MarkdownEditor
        key={[args.placeholder, args.autoResize, args.minHeight, args.maxHeight].join('|')}
        {...args}
        value={value}
        onValueChange={(next) => {
          setValue(next)
          args.onValueChange(next)
        }}
      />
    )
  },
} satisfies Meta<typeof MarkdownEditor>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/**
 * With no text, the placeholder shows. The editor still needs a height,
 * which `minHeight` gives here.
 */
export const Empty: Story = {
  args: {
    value: '',
    placeholder: 'Write the release notes…',
  },
}

/**
 * The value is the markdown text itself. There is no other format, and the
 * caller reads and writes plain text.
 */
export const Value: Story = {
  render: function ValueStory(args) {
    const [value, setValue] = useState(args.value)

    return (
      <div className="flex flex-col gap-3">
        <MarkdownEditor
          {...args}
          value={value}
          onValueChange={(next) => {
            setValue(next)
            args.onValueChange(next)
          }}
        />
        <p className="text-sm text-muted-foreground">
          The value holds <span className="font-medium text-foreground">{value.length}</span>{' '}
          characters.
        </p>
      </div>
    )
  },
}

/**
 * `autoResize` grows the editor with its text. `maxHeight` stops the growth,
 * and the editor scrolls after that.
 */
export const AutoResize: Story = {
  args: {
    autoResize: true,
    minHeight: '6rem',
    maxHeight: '14rem',
  },
}

/**
 * Without `autoResize` the editor takes its height from CSS, so the caller
 * must give it one.
 */
export const FixedHeight: Story = {
  args: {
    autoResize: false,
    className: 'h-64',
  },
}

/**
 * OverType draws a real textarea, so a `FieldLabel` names it through the `id`
 * in `textareaProps`. This is unlike the date field, whose parts are not a
 * labelable element and which draws its own label.
 */
export const InAForm: Story = {
  render: (args) => (
    <Field>
      <FieldLabel htmlFor="release-notes">Release notes</FieldLabel>
      <Sample {...args} initial={args.value} textareaProps={{ id: 'release-notes' }} />
      <FieldDescription>Markdown. The text goes out with the release.</FieldDescription>
    </Field>
  ),
}

/**
 * The browser spellcheck is off by default, because a markdown document
 * holds names and code that the dictionary does not carry.
 */
export const SpellCheck: Story = {
  args: {
    spellCheck: true,
  },
}
