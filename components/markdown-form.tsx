"use client"

import { useActionState, useState } from "react"
import { useFormStatus } from "react-dom"
import { FileTextIcon, SaveIcon, SendIcon, UploadCloudIcon } from "lucide-react"

import { editMarkdown, publishMarkdown, type PublishState } from "@/app/actions"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

const initialState: PublishState = {}

export function MarkdownForm({
  user = null,
  slug,
  initialMarkdown = "",
}: {
  user?: { name: string } | null
  slug?: string
  initialMarkdown?: string
}) {
  const [markdown, setMarkdown] = useState(initialMarkdown)
  const [fileName, setFileName] = useState("")
  const [state, action] = useActionState(
    slug ? editMarkdown : publishMarkdown,
    initialState
  )

  async function loadFile(file?: File) {
    if (!file) return
    setMarkdown(await file.text())
    setFileName(file.name)
  }

  return (
    <form action={action}>
      {slug && <input type="hidden" name="slug" value={slug} />}
      <FieldGroup>
        <Field data-invalid={Boolean(state.error)}>
          <FieldLabel htmlFor="markdown">Markdown</FieldLabel>
          <Textarea
            id="markdown"
            name="markdown"
            value={markdown}
            onChange={(event) => {
              setMarkdown(event.target.value)
              setFileName("")
            }}
            aria-invalid={Boolean(state.error)}
            placeholder="# Hello, world!"
            className="field-sizing-fixed min-h-44 resize-y font-mono"
            required
          />
          <FieldDescription>
            Markdown HTML is shown as text for safety.
          </FieldDescription>
          {state.error && <FieldError>{state.error}</FieldError>}
        </Field>
        <Field>
          <FieldLabel
            htmlFor="file"
            className="min-h-28 w-full cursor-pointer flex-col justify-center border border-dashed px-4 text-center hover:bg-muted/50"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault()
              void loadFile(event.dataTransfer.files[0])
            }}
          >
            <UploadCloudIcon />
            <span>{fileName || "Drop a .md file here or click to browse"}</span>
          </FieldLabel>
          <Input
            id="file"
            type="file"
            accept=".md,text/markdown"
            className="sr-only"
            onChange={(event) => void loadFile(event.target.files?.[0])}
          />
          <FieldDescription>
            {user || slug
              ? "The file replaces the text currently in the editor."
              : "Log in to keep your pages permanently — anonymous pages are deleted after 24 hours."}
          </FieldDescription>
        </Field>
        <PublishButton editing={Boolean(slug)} />
      </FieldGroup>
    </form>
  )
}

function PublishButton({ editing }: { editing: boolean }) {
  const { pending } = useFormStatus()

  return (
    <Button type="submit" disabled={pending}>
      {pending ? (
        <FileTextIcon data-icon="inline-start" />
      ) : editing ? (
        <SaveIcon data-icon="inline-start" />
      ) : (
        <SendIcon data-icon="inline-start" />
      )}
      {pending
        ? editing
          ? "Saving…"
          : "Publishing…"
        : editing
          ? "Save changes"
          : "Publish page"}
    </Button>
  )
}
