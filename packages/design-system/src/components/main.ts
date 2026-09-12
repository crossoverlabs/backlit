/*
 * @backlit/design-system
 *
 * (c) Backlit
 *
 * The coss component layer, re-exported under `@backlit/ui/components`. These
 * are vendored coss ui components (see ADR 0040), kept apart from Backlit's own
 * exports so a consumer composes the shell from the same coss instance Backlit's
 * components use — one context, one theme.
 */

export * from './ui/alert.tsx'
export * from './ui/autocomplete.tsx'
export * from './ui/banner.tsx'
export * from './ui/avatar.tsx'
export * from './ui/badge.tsx'
export * from './ui/button.tsx'
export * from './ui/calendar.tsx'
export * from './ui/card.tsx'
export * from './ui/chart.tsx'
export * from './ui/checkbox.tsx'
export * from './ui/collapsible.tsx'
export * from './ui/combobox.tsx'
export * from './ui/empty.tsx'
export * from './ui/field.tsx'
export * from './ui/frame.tsx'
export * from './ui/input.tsx'
export * from './ui/label.tsx'
export * from './ui/markdown.tsx'
export * from './ui/menu.tsx'
export * from './ui/dialog.tsx'
export * from './ui/popover.tsx'
export * from './ui/scroll-area.tsx'
export * from './ui/select.tsx'
export * from './ui/separator.tsx'
export * from './ui/sheet.tsx'
export * from './ui/sidebar.tsx'
export * from './ui/skeleton.tsx'
export * from './ui/spinner.tsx'
export * from './ui/switch.tsx'
export * from './ui/pagination.tsx'
export * from './ui/table.tsx'
export * from './ui/slider.tsx'
export * from './ui/tabs.tsx'
export * from './ui/textarea.tsx'
export * from './ui/toast.tsx'
export * from './ui/toggle.tsx'
export * from './ui/toggle-group.tsx'
export * from './ui/tooltip.tsx'

/*
 * The chat components, vendored from AI Elements and restyled on the coss
 * primitives above. They draw a conversation with an agent: the scroll
 * region, the messages, the tool calls, the approval card, the composer, and
 * the starter prompts.
 */
export * from './ai/conversation.tsx'
export * from './ai/message.tsx'
export * from './ai/tool.tsx'
export * from './ai/confirmation.tsx'
export * from './ai/prompt_input.tsx'
export * from './ai/suggestion.tsx'
