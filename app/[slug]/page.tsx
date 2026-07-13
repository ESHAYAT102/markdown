import { cache } from "react"
import { HouseIcon } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import rehypeHighlight from "rehype-highlight"
import rehypeSlug from "rehype-slug"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"

import { CodeBlock } from "@/components/code-block"
import { DeleteMarkdownButton } from "@/components/delete-markdown-button"
import { FloatingActions } from "@/components/floating-actions"
import { LinkedHeading } from "@/components/linked-heading"
import { PublishMarkdownDialog } from "@/components/publish-markdown-dialog"
import { Button } from "@/components/ui/button"
import { getCurrentUser } from "@/lib/auth"
import { deleteExpiredPages, sql } from "@/lib/db"
import { getMarkdownTitle } from "@/lib/markdown"

type PageData = {
  markdown: string
  title: string | null
  user_id: string | null
  updated_at: Date
}

const getPage = cache(async (slug: string) => {
  const [page] = await sql<PageData[]>`
    select markdown, title, user_id, updated_at from pages
    where slug = ${slug}
      and (user_id is not null or created_at >= now() - interval '24 hours')
  `
  return page
})

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const page = await getPage((await params).slug)
  return { title: page ? page.title || getMarkdownTitle(page.markdown) : "404" }
}

export default async function MarkdownPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  await deleteExpiredPages()
  const [user, page] = await Promise.all([getCurrentUser(), getPage(slug)])

  if (!page) notFound()

  const [bookmark] = user
    ? await sql`select 1 from bookmarks where user_id = ${user.id} and page_slug = ${slug}`
    : []

  return (
    <>
      <main className="mx-auto min-h-svh max-w-5xl px-6 py-20">
        <article className="markdown">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            rehypePlugins={[rehypeSlug, [rehypeHighlight, { detect: true }]]}
            components={{
              pre({ node, ...props }) {
                void node
                return <CodeBlock {...props} />
              },
              h1: ({ node, ...props }) => {
                void node
                return <LinkedHeading level={1} {...props} />
              },
              h2: ({ node, ...props }) => {
                void node
                return <LinkedHeading level={2} {...props} />
              },
              h3: ({ node, ...props }) => {
                void node
                return <LinkedHeading level={3} {...props} />
              },
              h4: ({ node, ...props }) => {
                void node
                return <LinkedHeading level={4} {...props} />
              },
              h5: ({ node, ...props }) => {
                void node
                return <LinkedHeading level={5} {...props} />
              },
              h6: ({ node, ...props }) => {
                void node
                return <LinkedHeading level={6} {...props} />
              },
            }}
          >
            {page.markdown}
          </ReactMarkdown>
        </article>
        <p className="mt-12 text-sm text-muted-foreground">
          Last edited{" "}
          <time dateTime={page.updated_at.toISOString()}>
            {page.updated_at.toLocaleString("en", {
              dateStyle: "medium",
              timeStyle: "short",
              timeZone: "UTC",
            })}{" "}
            UTC
          </time>
        </p>
      </main>
      <div className="fixed top-4 left-4 flex gap-2">
        <Button variant="outline" size="icon" asChild>
          <Link href="/" aria-label="Return to homepage">
            <HouseIcon />
          </Link>
        </Button>
        <PublishMarkdownDialog iconOnly />
      </div>
      {user?.id === page.user_id && (
        <>
          <DeleteMarkdownButton slug={slug} preview />
          <PublishMarkdownDialog slug={slug} markdown={page.markdown} preview />
        </>
      )}
      <FloatingActions
        key={slug}
        markdown={page.markdown}
        slug={slug}
        initialBookmarked={Boolean(bookmark)}
        canBookmark={Boolean(user)}
        isOwner={user?.id === page.user_id}
      />
    </>
  )
}
