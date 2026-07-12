"use client"

import { useState, useTransition } from "react"
import { LogOutIcon, UserRoundIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { authenticate, logOut } from "@/app/actions"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export function AuthDialog({
  user,
}: {
  user: { name: string; email: string } | null
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [error, setError] = useState("")
  const [pending, startTransition] = useTransition()

  function submit(formData: FormData) {
    startTransition(async () => {
      const result = await authenticate(formData)
      setError(result.error ?? "")
      if (result.ok) {
        setOpen(false)
        router.refresh()
        toast.success("You’re signed in")
      }
    })
  }

  function signOut() {
    startTransition(async () => {
      await logOut()
      setOpen(false)
      router.refresh()
      toast.success("Signed out")
    })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) setError("")
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <UserRoundIcon data-icon="inline-start" />
          {user ? user.name : "Log in"}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{user ? "Your account" : "Log in or register"}</DialogTitle>
          <DialogDescription>
            {user
              ? `Signed in as ${user.email}`
              : "An existing email logs you in. A new email creates your account."}
          </DialogDescription>
        </DialogHeader>
        {user ? (
          <DialogFooter>
            <Button variant="outline" onClick={signOut} disabled={pending}>
              <LogOutIcon data-icon="inline-start" />
              {pending ? "Signing out…" : "Log out"}
            </Button>
          </DialogFooter>
        ) : (
          <form action={submit}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="auth-name">Name</FieldLabel>
                <Input
                  id="auth-name"
                  name="name"
                  autoComplete="name"
                  minLength={2}
                  maxLength={80}
                  required
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="auth-email">Email</FieldLabel>
                <Input
                  id="auth-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  required
                />
              </Field>
              <Field data-invalid={Boolean(error)}>
                <FieldLabel htmlFor="auth-password">Password</FieldLabel>
                <Input
                  id="auth-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  minLength={8}
                  maxLength={128}
                  aria-invalid={Boolean(error)}
                  required
                />
                <FieldDescription>8–128 characters with a letter and number.</FieldDescription>
                {error && <FieldError>{error}</FieldError>}
              </Field>
              <DialogFooter>
                <Button type="submit" disabled={pending}>
                  {pending ? "Continuing…" : "Continue"}
                </Button>
              </DialogFooter>
            </FieldGroup>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
