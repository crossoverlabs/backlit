/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { createContext, use } from 'react'
import type { TargetMode } from '@backlit/contract'

import { E_MISSING_BACKLIT_PROVIDER } from './errors.ts'
import type { BacklitContextValue, ViewAddress } from './types.ts'

/**
 * Holds the client, the link and the component registries for everything
 * rendered below the provider.
 *
 * It defaults to `null` rather than to a usable value. Without a provider there
 * is no client to fetch through and no components to render with, so reading it
 * throws instead of quietly rendering a broken page.
 *
 * It lives in its own module so that a component can read the context without
 * importing the provider, which imports every component in turn.
 */
export const BacklitContext = createContext<BacklitContextValue | null>(null)

/**
 * Reads the Backlit context. Throws if called outside a provider, which is
 * always a mistake in how the app is assembled rather than a state to handle.
 */
export function useBacklit(): BacklitContextValue {
  const value = use(BacklitContext)
  if (!value) {
    throw new E_MISSING_BACKLIT_PROVIDER()
  }
  return value
}

/**
 * The surface the current subtree renders into: `page` everywhere except
 * under the dialog host, which provides the mode the view opened in. Every
 * request made below reads it and carries it as `X-Backlit-Mode`, so the
 * server answers for the surface.
 */
export const SurfaceContext = createContext<TargetMode>('page')

/** Reads the surface the current subtree renders into. */
export function useSurface(): TargetMode {
  return use(SurfaceContext)
}

/**
 * The dialog the current subtree renders in, as its position in the host's
 * dialog stack, or `undefined` on a page. The search params adapter takes
 * it, so each dialog reads and writes its own search state ([[0169]]).
 */
export const DialogIndexContext = createContext<number | undefined>(undefined)

/** Reads the position of the dialog the current subtree renders in. */
export function useDialogIndex(): number | undefined {
  return use(DialogIndexContext)
}

/**
 * Closes the dialog the current subtree renders in — provided by
 * `BacklitViewDialog`, and a no-op on a page, where there is nothing to
 * close. Walking history back is what closing is: the pop drops the entry
 * that carried the dialog's state.
 */
export const DialogCloseContext = createContext<() => void>(() => {})

/** Reads the closer for the dialog the current subtree renders in. */
export function useDialogClose(): () => void {
  return use(DialogCloseContext)
}

/**
 * The initial values of the nearest form, exactly as its node carried them
 * ([[0099]]). The form's own state holds the split version — a selected
 * option collapsed to its value half — so the pair, and with it the label a
 * picker opens showing, survives only here.
 *
 * It defaults to `undefined` rather than throwing: an input outside a form,
 * or inside a form that opened with nothing, simply has nothing to read.
 */
export const FormInitialContext = createContext<Record<string, unknown> | undefined>(undefined)

/**
 * Reads the nearest form's raw initial values, or `undefined` when there are
 * none to read.
 */
export function useFormInitial(): Record<string, unknown> | undefined {
  return use(FormInitialContext)
}

/**
 * The address of the nearest view, plus the ID of the nearest zone inside it
 * ([[0189]], [[0208]]). `ViewAddressScope` provides the value for a view page
 * and for a zone. A view in a dialog or a drawer is drawn by the view page, so it
 * provides its own address, and that address applies below it.
 *
 * It is separate from `PendingContext`, although the two have providers in the
 * same locations. The pending state changes with each request, and the address
 * changes only on navigation. A reader of one must not render again for the
 * other.
 */
export const ViewAddressContext = createContext<(ViewAddress & { zone?: string }) | undefined>(
  undefined
)

/**
 * Reads the address of the nearest view, or `undefined` outside a view. A host
 * component calls it to select its behaviour from its location. For example,
 * one Markdown preview draws a different email layout for each resource.
 */
export function useViewAddress(): (ViewAddress & { zone?: string }) | undefined {
  return use(ViewAddressContext)
}

/**
 * Whether the content of the current subtree is stale: it is the previous
 * response, and a new response is on its way ([[0186]]). `PendingScope`
 * provides the value for a view page and for a zone. No component writes it.
 * The scope reads it from the request that it already holds.
 */
export const PendingContext = createContext(false)

/**
 * Reads the pending state of the nearest scope. A data block calls it and puts
 * its content in a `PendingRegion`. A control block and a container block do
 * not call it, so they stay sharp and usable.
 */
export function usePending(): boolean {
  return use(PendingContext)
}

/**
 * How a scope below the root scope says that it is pending. The root scope
 * draws the one progress bar of the view, so it must know about each scope
 * below it. The argument is `1` when the scope becomes pending and `-1` when
 * it stops.
 */
export const PendingReportContext = createContext<((change: 1 | -1) => void) | undefined>(undefined)
