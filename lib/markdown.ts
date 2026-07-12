export function getMarkdownTitle(markdown: string) {
  return markdown.match(/^#\s+(.+?)\s*$/m)?.[1].trim().slice(0, 200) || "Untitled Markdown"
}
