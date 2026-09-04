import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import {
  Card,
  Alert,
  Field,
  Input,
  Button,
  CardTitle,
  CardPanel,
  FieldItem,
  FieldLabel,
  CardHeader,
  AlertDescription,
  CardDescription,
} from '@backlit/design-system'

import { login } from './session.ts'

/**
 * The sign-in page. It is a plain React page outside the Backlit shell,
 * built from the same design-system components the shell uses.
 */
export function LoginPage(): React.ReactElement {
  const navigate = useNavigate()
  const [email, setEmail] = useState('priya@gurgaonhomes.in')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError(null)
    try {
      await login(email, password)
      await navigate({ to: '/' })
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Sign in failed.')
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-background p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Gurgaon Homes</CardTitle>
          <CardDescription>Sign in to the CRM.</CardDescription>
        </CardHeader>
        <CardPanel>
          <form className="flex flex-col gap-4" onSubmit={submit}>
            <Field>
              <FieldLabel>Email</FieldLabel>
              <FieldItem>
                <Input
                  type="email"
                  name="email"
                  autoComplete="username"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </FieldItem>
            </Field>
            <Field>
              <FieldLabel>Password</FieldLabel>
              <FieldItem>
                <Input
                  type="password"
                  name="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
              </FieldItem>
            </Field>
            {error === null ? null : (
              <Alert variant="error">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <Button type="submit" disabled={pending}>
              {pending ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>
        </CardPanel>
      </Card>
    </main>
  )
}
