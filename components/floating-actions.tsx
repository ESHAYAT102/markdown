"use client"

import { useState, useTransition } from "react"
import {
  BookmarkCheckIcon,
  BookmarkIcon,
  CopyIcon,
  MoonStarIcon,
  Share2Icon,
  SunIcon,
} from "lucide-react"
import { useTheme } from "next-themes"
import { toast } from "sonner"

import { toggleBookmark } from "@/app/actions"
import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

export function FloatingActions({
  markdown,
  slug,
  initialBookmarked = false,
  canBookmark = false,
  isOwner = false,
}: {
  markdown?: string
  slug?: string
  initialBookmarked?: boolean
  canBookmark?: boolean
  isOwner?: boolean
}) {
  const { resolvedTheme, setTheme } = useTheme()
  const [bookmarked, setBookmarked] = useState(initialBookmarked)
  const [pending, startTransition] = useTransition()

  async function share() {
    if (navigator.share) {
      await navigator.share({ title: document.title, url: location.href })
      return
    }
    await navigator.clipboard.writeText(location.href)
    toast.success("Link copied")
  }

  async function copyMarkdown() {
    try {
      await navigator.clipboard.writeText(markdown ?? "")
      toast.success("Markdown copied")
    } catch {
      toast.error("Could not copy Markdown")
    }
  }

  function bookmark() {
    if (!canBookmark) {
      toast.error("Log in to bookmark pages")
      return
    }

    startTransition(async () => {
      const result = await toggleBookmark(slug ?? "")
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      setBookmarked(Boolean(result.bookmarked))
      toast.success(result.bookmarked ? "Page bookmarked" : "Bookmark removed")
    })
  }

  return (
    <div className="fixed top-4 right-4 flex gap-2">
      {markdown !== undefined && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              aria-label="Copy Markdown"
              onClick={copyMarkdown}
            >
              <CopyIcon />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Copy Markdown</TooltipContent>
        </Tooltip>
      )}
      {slug && !isOwner && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              aria-label={bookmarked ? "Remove bookmark" : "Bookmark page"}
              onClick={bookmark}
              disabled={pending}
            >
              {bookmarked ? <BookmarkCheckIcon /> : <BookmarkIcon />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            {bookmarked ? "Remove bookmark" : "Bookmark page"}
          </TooltipContent>
        </Tooltip>
      )}
      {slug && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="outline" size="icon" aria-label="Share this page" onClick={share}>
              <Share2Icon />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Share</TooltipContent>
        </Tooltip>
      )}
      {!slug && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="outline" size="icon" asChild>
              <a
                href="https://github.com/ESHAYAT102/markdown-preview"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0 1 12 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z" />
                </svg>
              </a>
            </Button>
          </TooltipTrigger>
          <TooltipContent>GitHub Repo</TooltipContent>
        </Tooltip>
      )}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            aria-label="Toggle color theme"
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
          >
            <SunIcon className="hidden dark:block" />
            <MoonStarIcon className="dark:hidden" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Toggle theme</TooltipContent>
      </Tooltip>
    </div>
  )
}
