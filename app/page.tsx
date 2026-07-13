import { BookmarkIcon, FileTextIcon } from "lucide-react"
import Link from "next/link"

import { AuthDialog } from "@/components/auth-dialog"
import { DeleteMarkdownButton } from "@/components/delete-markdown-button"
import { FloatingActions } from "@/components/floating-actions"
import { PublishMarkdownDialog } from "@/components/publish-markdown-dialog"
import { RemoveBookmarkButton } from "@/components/remove-bookmark-button"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { getCurrentUser } from "@/lib/auth"
import { deleteExpiredPages, sql } from "@/lib/db"
import { getMarkdownTitle } from "@/lib/markdown"

export default async function Page() {
  await deleteExpiredPages()
  const user = await getCurrentUser()
  const [pages, bookmarks] = user
    ? await Promise.all([
        sql<{ slug: string; title: string | null; markdown: string }[]>`
          select slug, title, markdown from pages
          where user_id = ${user.id}
          order by created_at desc
        `,
        sql<{ slug: string; title: string | null; markdown: string }[]>`
          select pages.slug, pages.title, pages.markdown
          from bookmarks
          join pages on pages.slug = bookmarks.page_slug
          where bookmarks.user_id = ${user.id}
          order by bookmarks.created_at desc
        `,
      ])
    : [[], []]

  return (
    <>
      <main className="flex min-h-svh items-center justify-center p-6 py-20">
        <div className="flex w-full max-w-5xl flex-col gap-4">
          <PublishMarkdownDialog user={user} />
          <Card>
            <CardHeader>
              <CardTitle>
                {user ? "Your markdowns" : "Keep everything in sync"}
              </CardTitle>
              <CardDescription>
                {user
                  ? pages.length
                    ? `${pages.length} saved ${pages.length === 1 ? "page" : "pages"}`
                    : "Your published pages will appear here."
                  : "Log in to keep track of every Markdown page you publish. Without an account, your pages are deleted after 24 hours."}
              </CardDescription>
              <CardAction>
                <AuthDialog user={user} />
              </CardAction>
            </CardHeader>
            {pages.length > 0 && (
              <CardContent className="flex flex-col gap-2">
                {pages.map((page) => (
                  <div key={page.slug} className="flex gap-2">
                    <Button variant="outline" className="min-w-0 flex-1" asChild>
                      <Link href={`/${page.slug}`}>
                        <FileTextIcon data-icon="inline-start" />
                        <span className="truncate">
                          {page.title || getMarkdownTitle(page.markdown)}
                        </span>
                      </Link>
                    </Button>
                    <PublishMarkdownDialog
                      slug={page.slug}
                      markdown={page.markdown}
                    />
                    <DeleteMarkdownButton slug={page.slug} />
                  </div>
                ))}
              </CardContent>
            )}
          </Card>
          {user && (
            <Card>
              <CardHeader>
                <CardTitle>Bookmarks</CardTitle>
                <CardDescription>
                  {bookmarks.length
                    ? `${bookmarks.length} bookmarked ${bookmarks.length === 1 ? "page" : "pages"}`
                    : "Pages you bookmark will appear here."}
                </CardDescription>
              </CardHeader>
              {bookmarks.length > 0 && (
                <CardContent className="flex flex-col gap-2">
                  {bookmarks.map((page) => (
                    <div key={page.slug} className="flex gap-2">
                      <Button variant="outline" className="min-w-0 flex-1" asChild>
                        <Link href={`/${page.slug}`}>
                          <BookmarkIcon data-icon="inline-start" />
                          <span className="truncate">
                            {page.title || getMarkdownTitle(page.markdown)}
                          </span>
                        </Link>
                      </Button>
                      <RemoveBookmarkButton slug={page.slug} />
                    </div>
                  ))}
                </CardContent>
              )}
            </Card>
          )}
        </div>
      </main>
      <FloatingActions />
    </>
  )
}
