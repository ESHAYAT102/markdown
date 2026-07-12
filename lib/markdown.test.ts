import assert from "node:assert/strict"
import test from "node:test"

import { getMarkdownTitle } from "@/lib/markdown"

test("uses the first H1 as the Markdown title", () => {
  assert.equal(getMarkdownTitle("## Intro\n# Main title\n# Later"), "Main title")
  assert.equal(getMarkdownTitle("No heading"), "Untitled Markdown")
})
