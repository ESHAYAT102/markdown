"use client"

import { FilePlus2Icon, PencilIcon, PlusIcon } from "lucide-react"

import { MarkdownForm } from "@/components/markdown-form"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

export function PublishMarkdownDialog({
  iconOnly = false,
  user = null,
  slug,
  markdown,
  preview = false,
}: {
  iconOnly?: boolean
  user?: { name: string } | null
  slug?: string
  markdown?: string
  preview?: boolean
}) {
  const editing = Boolean(slug)

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant={iconOnly || editing ? "outline" : "default"}
          size={iconOnly || editing ? "icon" : "lg"}
          className={
            preview
              ? "fixed right-14 bottom-4"
              : iconOnly || editing
                ? undefined
                : "self-start"
          }
          aria-label={
            editing
              ? "Edit Markdown"
              : iconOnly
                ? "Publish Markdown"
                : undefined
          }
        >
          {editing ? (
            <PencilIcon />
          ) : iconOnly ? (
            <PlusIcon />
          ) : (
            <>
              <FilePlus2Icon data-icon="inline-start" />
              Publish Markdown
            </>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-5xl">
        <DialogHeader>
          <DialogTitle>
            {editing ? "Edit Markdown" : "Publish Markdown"}
          </DialogTitle>
          <DialogDescription>
            {editing
              ? "Update the Markdown for this page."
              : "Paste your Markdown or load a .md file. You'll get a permanent, shareable page."}
          </DialogDescription>
        </DialogHeader>
        <MarkdownForm user={user} slug={slug} initialMarkdown={markdown} />
      </DialogContent>
    </Dialog>
  )
}
