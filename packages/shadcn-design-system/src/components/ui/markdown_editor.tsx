import * as React from 'react'
import OverType, { type OverTypeInstance } from 'overtype'

import { overTypeTheme } from '../../lib/overtype_theme.ts'
import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

type MarkdownEditorProps = {
  'className'?: string | undefined
  /**
   * The markdown text. The editor is always controlled, so the caller holds
   * the text.
   */
  'value': string
  /** Answers with the markdown text after each change. */
  'onValueChange': (value: string) => void
  /** The text shown while the editor is empty. */
  'placeholder'?: string | undefined
  /** The name the editor reports to a screen reader. */
  'aria-label'?: string | undefined
  /** The element that names the editor. */
  'aria-labelledby'?: string | undefined
  /** Grows the editor with its text, between `minHeight` and `maxHeight`. */
  'autoResize'?: boolean | undefined
  /** The smallest height, as a CSS length. */
  'minHeight'?: string | undefined
  /** The largest height, as a CSS length. Nothing means no limit. */
  'maxHeight'?: string | undefined
  /** Turns on the spellcheck of the browser. */
  'spellCheck'?: boolean | undefined
  /** Moves the cursor into the editor when the page draws it. */
  'autoFocus'?: boolean | undefined
  /**
   * Attributes for the textarea that OverType draws, such as `name`, `id`,
   * `required` or `readOnly`. The textarea is a real one, so it takes part in
   * a form and answers to a `label` that names its `id`.
   */
  'textareaProps'?: Record<string, unknown> | undefined
}

/**
 * A markdown editor.
 *
 * It draws a textarea with no colour of its own over a preview that carries
 * the colour, so a person edits the markdown text itself and still sees the
 * marks. There is no second mode and no rich text: the value is the markdown.
 *
 * The editor is always controlled. It writes the text back only when the text
 * it holds differs from the text it was given, because writing on every
 * keystroke moves the cursor to the end.
 *
 * OverType's own toolbar is off. We draw our own from our `Button`, and it
 * goes outside the editor, because OverType resets every element inside its
 * container with `!important`.
 *
 * The colours come from our tokens through {@link overTypeTheme}, so a page
 * that changes its theme re-colours the editor through the cascade.
 */
function MarkdownEditor({
  className,
  value,
  onValueChange,
  placeholder,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  autoResize = false,
  minHeight,
  maxHeight,
  spellCheck = false,
  autoFocus = false,
  textareaProps,
}: MarkdownEditorProps) {
  const containerRef = React.useRef<HTMLDivElement>(null)
  const editorRef = React.useRef<OverTypeInstance | null>(null)
  const changeRef = React.useRef(onValueChange)

  /*
   * The options are read once, when the editor is built. They are held in a
   * ref so that they do not build it again. To change an option, draw the
   * editor again with a new `key`.
   */
  const optionsRef = React.useRef({
    placeholder,
    ariaLabel,
    ariaLabelledBy,
    autoResize,
    minHeight,
    maxHeight,
    spellCheck,
    autoFocus,
    textareaProps,
    value,
  })

  /*
   * The callback is kept fresh in a ref, so a caller that gives a new
   * function on each render does not tear the editor down and build it again.
   * A ref cannot be written while the component draws, so it is written after.
   */
  React.useEffect(() => {
    changeRef.current = onValueChange
  })

  React.useEffect(() => {
    const element = containerRef.current

    if (element === null) {
      return
    }

    const settings = optionsRef.current

    /* The theme is global, and it is the same object every time. */
    OverType.setTheme(overTypeTheme)

    const [instance] = new OverType(element, {
      value: settings.value,
      placeholder: settings.placeholder ?? '',
      toolbar: false,
      showStats: false,
      autofocus: settings.autoFocus,
      spellcheck: settings.spellCheck,
      autoResize: settings.autoResize,
      ...(settings.minHeight === undefined ? {} : { minHeight: settings.minHeight }),
      ...(settings.maxHeight === undefined ? {} : { maxHeight: settings.maxHeight }),
      textareaProps: {
        ...(settings.ariaLabel === undefined ? {} : { 'aria-label': settings.ariaLabel }),
        ...(settings.ariaLabelledBy === undefined
          ? {}
          : { 'aria-labelledby': settings.ariaLabelledBy }),
        ...settings.textareaProps,
      },
      onChange: (next) => {
        changeRef.current(next)
      },
    })

    editorRef.current = instance ?? null

    return () => {
      instance?.destroy()
      editorRef.current = null
    }
  }, [])

  /*
   * A value from outside is written in. The guard keeps the cursor where it
   * is while a person types, because every keystroke sends a value back and
   * returns it here.
   */
  React.useEffect(() => {
    const instance = editorRef.current

    if (instance !== null && instance.getValue() !== value) {
      instance.setValue(value)
    }
  }, [value])

  const variantClasses = getVariantClasses('cn-markdown-editor', {})

  /*
   * The shape of a fenced code block.
   *
   * OverType draws the block as three elements in a row: the opening fence,
   * a `pre` with the code, and the closing fence. All three carry the same
   * ground, so they read as one block.
   *
   * The room at the sides is padding with an equal negative margin. The box
   * grows, and the text does not move. It must not move, because the
   * textarea that takes the typing lies exactly on the preview, and padding
   * on its own would put the cursor beside the letters.
   *
   * There is no room at the top and the bottom. The same pair would pull the
   * block over the line above it and cover the tails of its letters.
   *
   * `!important` answers OverType's own reset, which sets `margin` and
   * `padding` to zero for every element inside its container, and gives
   * every `pre` a radius of its own. The rules name only OverType's classes.
   *
   * The class of the `pre` is named twice on purpose. OverType's rule for a
   * `pre` counts the same as ours, and both are `!important`, so the one
   * written later would win. OverType writes its stylesheet when it starts,
   * which is after ours. The second class raises the count of ours, so the
   * order stops deciding.
   */
  const codeBlockClasses = [
    '[&_.code-block-line]:-mx-3!',
    '[&_.code-block-line]:px-3!',
    '[&_pre.code-block.code-block]:-mx-3!',
    '[&_pre.code-block.code-block]:px-3!',
    '[&_pre.code-block.code-block]:rounded-none!',
    '[&_.code-block-line:has(+pre.code-block)]:rounded-t-md',
    '[&_pre.code-block+.code-block-line]:rounded-b-md',
  ].join(' ')

  /*
   * The box clips what it holds. OverType gives its own container and its
   * wrapper `overflow: visible !important`, so the text layers keep square
   * corners and cross the radius of the border. The clip cuts them to it.
   * Nothing is lost, because the only part OverType draws outside its box is
   * the menu of its own toolbar, which is off.
   */
  const classes = cn(
    'w-full overflow-hidden rounded-lg border border-input bg-transparent text-base transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 md:text-sm dark:bg-input/30',
    codeBlockClasses,
    className,
    variantClasses
  )

  return <div ref={containerRef} data-slot="markdown-editor" className={classes} />
}

export { MarkdownEditor }
export type { MarkdownEditorProps }
