"use client"

import { FilePlus2Icon, PlusIcon } from "lucide-react"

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
}: {
  iconOnly?: boolean
  user?: { name: string } | null
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant={iconOnly ? "outline" : "default"}
          size={iconOnly ? "icon" : "lg"}
          className={iconOnly ? undefined : "self-start"}
          aria-label={iconOnly ? "Publish Markdown" : undefined}
        >
          {iconOnly ? (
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
          <DialogTitle>Publish Markdown</DialogTitle>
          <DialogDescription>
            Paste your Markdown or load a .md file. You'll get a permanent,
            shareable page.
          </DialogDescription>
        </DialogHeader>
        <MarkdownForm user={user} />
      </DialogContent>
    </Dialog>
  )
}
