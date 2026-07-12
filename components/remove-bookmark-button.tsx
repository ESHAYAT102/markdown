"use client"

import { useTransition } from "react"
import { BookmarkXIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { toggleBookmark } from "@/app/actions"
import { Button } from "@/components/ui/button"

export function RemoveBookmarkButton({ slug }: { slug: string }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  function remove() {
    startTransition(async () => {
      const result = await toggleBookmark(slug)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success("Bookmark removed")
      router.refresh()
    })
  }

  return (
    <Button
      variant="outline"
      size="icon"
      aria-label="Remove bookmark"
      onClick={remove}
      disabled={pending}
    >
      <BookmarkXIcon />
    </Button>
  )
}
