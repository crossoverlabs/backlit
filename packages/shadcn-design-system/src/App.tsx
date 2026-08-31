import { Button } from "@/components/ui/button"

export function App() {
  return (
    <div className="flex min-h-svh p-6">
      <div className="flex max-w-md min-w-0 flex-col gap-4 text-sm leading-loose">
        <div>
          <h1 className="font-medium">Project ready!</h1>
          <p>You may now add components and start building.</p>
          <p>We&apos;ve already added the button component for you.</p>
          <div className="flex">
          <Button className="mt-2" variant="default">Button</Button>
          <Button className="mt-2" variant="outline">Button</Button>
          <Button className="mt-2" variant="secondary">Button</Button>
          <Button className="mt-2" variant="ghost">Button</Button>
          <Button className="mt-2" variant="destructive">Button</Button>
          <Button className="mt-2" variant="link" size="default">Button</Button>
          <Button className="mt-2" variant="secondary" size="xs">Button</Button>
          <Button className="mt-2" variant="default" size="sm">Button</Button>
          <Button className="mt-2" variant="default" size="lg">Button</Button>
          </div>
        </div>
        <div className="font-mono text-xs text-muted-foreground">
          (Press <kbd>d</kbd> to toggle dark mode)
        </div>
      </div>
    </div>
  )
}

export default App
