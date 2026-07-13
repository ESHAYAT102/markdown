"use client"

import { useState, useTransition } from "react"
import { Trash2Icon } from "lucide-react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { deleteMarkdown } from "@/app/actions"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"

export function DeleteMarkdownButton({
  slug,
  preview = false,
}: {
  slug: string
  preview?: boolean
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()

  function remove() {
    startTransition(async () => {
      const result = await deleteMarkdown(slug)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      setOpen(false)
      toast.success("Markdown deleted")
      if (preview) router.replace("/")
      else router.refresh()
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <div
        className={
          preview
            ? "fixed right-4 bottom-4 before:absolute before:inset-px before:bg-background"
            : undefined
        }
      >
        <DialogTrigger asChild>
          <Button
            variant="destructive"
            size="icon"
            className={preview ? "relative" : undefined}
            aria-label="Delete Markdown"
          >
            <Trash2Icon />
          </Button>
        </DialogTrigger>
      </div>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete this Markdown?</DialogTitle>
          <DialogDescription>
            This permanently deletes the page and its shareable link. This
            action cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>
          <Button variant="destructive" onClick={remove} disabled={pending}>
            {pending ? "Deleting…" : "Delete"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
