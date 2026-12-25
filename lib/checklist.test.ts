import assert from "node:assert/strict"
import test from "node:test"
import { legacyChecklistItems, reconcileChecklistItems } from "./checklist"

test("an inserted or moved task does not inherit the checkbox at its old offset", () => {
  const before = "- [ ] Alpha\n- [ ] Gamma\n"
  const previous = legacyChecklistItems(before)
  const after = "- [ ] Beta\n- [x] Gamma\n- [ ] Alpha\n"
  const next = reconcileChecklistItems(before, after, previous)

  assert.equal(next[after.indexOf("- [ ] Alpha")], previous[0])
  assert.equal(next[after.indexOf("- [x] Gamma")], previous[before.indexOf("- [ ] Gamma")])
  assert.ok(!Object.values(previous).includes(next[0]))
})

test("duplicate or removed tasks do not transfer a completion by accident", () => {
  const before = "- [ ] Same label\n- [ ] Keep\n"
  const after = "- [ ] Same label\n- [ ] Same label\n"
  const previous = legacyChecklistItems(before)
  const duplicated = reconcileChecklistItems(before, after, previous)
  assert.equal(new Set(Object.values(duplicated)).size, 2)
  assert.ok(Object.values(duplicated).every((id) => !Object.values(previous).includes(id)))

  const empty = reconcileChecklistItems(before, "", previous)
  const readded = reconcileChecklistItems("", before, empty)
  assert.ok(Object.values(readded).every((id) => !Object.values(previous).includes(id)))
})

test("task positions follow the GFM parser, including nested lists and code fences", () => {
  const markdown = "```\n- [ ] Code\n```\n\n- [ ] Parent\n  - [ ] Child\n"
  const items = legacyChecklistItems(markdown)
  assert.deepEqual(Object.keys(items).map(Number), [
    markdown.indexOf("- [ ] Parent"),
    markdown.indexOf("- [ ] Child"),
  ])
})
