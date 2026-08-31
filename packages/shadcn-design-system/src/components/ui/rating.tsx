import * as React from "react"
import { StarIcon } from "@phosphor-icons/react"

import { getVariantClasses } from "@/lib/get-variant-classes"
import { cn } from "@/lib/utils"

const RATING_STEP = 0.5

type RatingSize = "sm" | "default" | "lg"

type RatingContextValue = {
  value: number
  previewValue: number | null
  maxValue: number
  readOnly: boolean
  disabled: boolean
  selectValue: (value: number) => void
  setPreviewValue: (value: number | null) => void
  registerItemValue: (value: number) => void
}

function getValueFromPointer(
  clientX: number,
  rect: DOMRect,
  itemValue: number
) {
  const isLeftHalf = clientX - rect.left < rect.width / 2
  return isLeftHalf ? itemValue - RATING_STEP : itemValue
}

const RatingContext = React.createContext<RatingContextValue | null>(null)

function useRatingContext(component: string) {
  const context = React.useContext(RatingContext)

  if (!context) {
    throw new Error(`${component} must be used within a Rating.`)
  }

  return context
}

function Rating({
  className,
  size = "default",
  value: valueProp,
  defaultValue = 0,
  onValueChange,
  readOnly = false,
  disabled = false,
  onKeyDown,
  onPointerLeave,
  ...props
}: Omit<React.ComponentProps<"div">, "defaultValue"> & {
  size?: RatingSize
  value?: number
  defaultValue?: number
  onValueChange?: (value: number) => void
  readOnly?: boolean
  disabled?: boolean
}) {
  const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue)
  const [previewValue, setPreviewValue] = React.useState<number | null>(null)
  const [maxValue, setMaxValue] = React.useState(0)

  const isControlled = valueProp !== undefined
  const value = isControlled ? valueProp : uncontrolledValue

  const registerItemValue = React.useCallback((itemValue: number) => {
    setMaxValue((current) => Math.max(current, itemValue))
  }, [])

  const selectValue = React.useCallback(
    (nextValue: number) => {
      const clamped = Math.min(Math.max(nextValue, 0), maxValue || nextValue)
      if (!isControlled) setUncontrolledValue(clamped)
      onValueChange?.(clamped)
    },
    [isControlled, maxValue, onValueChange]
  )

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    onKeyDown?.(event)

    if (readOnly || disabled || event.defaultPrevented || maxValue === 0) return

    let nextValue: number

    switch (event.key) {
      case "ArrowRight":
      case "ArrowUp":
        nextValue = Math.min(value + RATING_STEP, maxValue)
        break
      case "ArrowLeft":
      case "ArrowDown":
        nextValue = Math.max(value - RATING_STEP, 0)
        break
      case "Home":
        nextValue = 0
        break
      case "End":
        nextValue = maxValue
        break
      default:
        return
    }

    if (nextValue === value) return

    event.preventDefault()
    selectValue(nextValue)
  }

  const contextValue = React.useMemo<RatingContextValue>(
    () => ({
      value,
      previewValue,
      maxValue,
      readOnly,
      disabled,
      selectValue,
      setPreviewValue,
      registerItemValue,
    }),
    [
      value,
      previewValue,
      maxValue,
      readOnly,
      disabled,
      selectValue,
      registerItemValue,
    ]
  )

  const variantClasses = getVariantClasses("cn-rating", { size })
  const classes = cn(
    "group/rating flex w-fit items-center data-[size=default]:gap-0.5 data-[size=lg]:gap-1 data-[size=sm]:gap-0.5 data-disabled:opacity-50",
    className,
    variantClasses
  )

  return (
    <RatingContext.Provider value={contextValue}>
      <div
        data-slot="rating"
        data-size={size}
        data-disabled={disabled || undefined}
        data-readonly={readOnly || undefined}
        role={readOnly ? "img" : "slider"}
        aria-label={readOnly ? `Rating: ${value}` : "Rating"}
        aria-valuemin={readOnly ? undefined : 0}
        aria-valuemax={readOnly ? undefined : maxValue || undefined}
        aria-valuenow={readOnly ? undefined : value}
        aria-valuetext={
          readOnly ? undefined : `${value} out of ${maxValue || "—"}`
        }
        tabIndex={readOnly || disabled ? undefined : 0}
        className={classes}
        onKeyDown={handleKeyDown}
        onPointerLeave={(event) => {
          onPointerLeave?.(event)
          setPreviewValue(null)
        }}
        {...props}
      />
    </RatingContext.Provider>
  )
}

function RatingItem({
  className,
  value: itemValue,
  onClick,
  onPointerMove,
  ...props
}: React.ComponentProps<"button"> & { value: number }) {
  const {
    value,
    previewValue,
    readOnly,
    disabled,
    selectValue,
    setPreviewValue,
    registerItemValue,
  } = useRatingContext("RatingItem")

  React.useLayoutEffect(() => {
    registerItemValue(itemValue)
  }, [itemValue, registerItemValue])

  const activeValue = previewValue ?? value
  const fillRatio = Math.min(Math.max(activeValue - itemValue + 1, 0), 1)

  const variantClasses = getVariantClasses("cn-rating-item", {})
  const classes = cn(
    "relative inline-flex shrink-0 rounded-sm text-muted-foreground/40 outline-none group-data-[size=default]/rating:size-4 group-data-[size=lg]/rating:size-6 group-data-[size=sm]/rating:size-3 focus-visible:ring-3 focus-visible:ring-ring/50 data-disabled:cursor-not-allowed [&>svg]:size-full",
    !readOnly && !disabled && "cursor-pointer",
    className,
    variantClasses
  )

  const icons = (
    <>
      <StarIcon aria-hidden className="size-full" />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 overflow-hidden text-warning"
        style={{ width: `${fillRatio * 100}%` }}
      >
        <StarIcon
          weight="fill"
          className="h-full max-w-none"
          style={{ width: fillRatio > 0 ? `${100 / fillRatio}%` : "100%" }}
        />
      </span>
    </>
  )

  if (readOnly) {
    return (
      <span data-slot="rating-item" data-value={itemValue} className={classes}>
        {icons}
      </span>
    )
  }

  return (
    <button
      type="button"
      aria-hidden
      tabIndex={-1}
      data-slot="rating-item"
      data-value={itemValue}
      data-disabled={disabled || undefined}
      disabled={disabled}
      className={classes}
      onClick={(event) => {
        onClick?.(event)
        if (event.defaultPrevented) return
        selectValue(
          getValueFromPointer(
            event.clientX,
            event.currentTarget.getBoundingClientRect(),
            itemValue
          )
        )
      }}
      onPointerMove={(event) => {
        onPointerMove?.(event)
        setPreviewValue(
          getValueFromPointer(
            event.clientX,
            event.currentTarget.getBoundingClientRect(),
            itemValue
          )
        )
      }}
      {...props}
    >
      {icons}
    </button>
  )
}

function RatingLabel({ className, ...props }: React.ComponentProps<"span">) {
  const variantClasses = getVariantClasses("cn-rating-label", {})

  return (
    <span
      data-slot="rating-label"
      className={cn(
        "ml-1.5 text-muted-foreground tabular-nums group-data-[size=default]/rating:text-sm group-data-[size=lg]/rating:text-base group-data-[size=sm]/rating:text-xs",
        className,
        variantClasses
      )}
      {...props}
    />
  )
}

export { Rating, RatingItem, RatingLabel }
