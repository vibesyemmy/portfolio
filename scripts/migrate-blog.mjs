// One-time migration: convert the Markdown blog posts in src/content/blog/*.md
// into Sanity Portable Text and write studio/seed/blog.ndjson with metadata +
// body for every post.
//
// Re-runnable: it always regenerates the ndjson from the .md files (the
// backup) and never touches the .md files.
//
// Run:  node scripts/migrate-blog.mjs

import { createProcessor } from '@mdx-js/mdx'
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { join, basename } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = fileURLToPath(new URL('.', import.meta.url))
const ROOT = join(HERE, '..')
const BLOG_DIR = join(ROOT, 'src/content/blog')
const SEED_PATH = join(ROOT, 'studio/seed/blog.ndjson')

const processor = createProcessor()
const warnings = []

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

const collapse = (value) => String(value ?? '').replace(/\s+/g, ' ')

const makeKeyGen = () => {
  let n = 0
  return () => `k${n++}`
}

// Drop keys whose value is undefined; preserves insertion order.
const set = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== null))

// The frontmatter here is simple `key: value` pairs (values optionally quoted).
function parseFrontmatter(src) {
  const match = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/)
  if (!match) return { data: {}, body: src }
  const data = {}
  for (const line of match[1].split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/)
    if (!m) continue
    let value = m[2].trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    data[m[1]] = value
  }
  return { data, body: src.slice(match[0].length) }
}

// ---------------------------------------------------------------------------
// inline markdown -> spans + markDefs (+ collected images)
// ---------------------------------------------------------------------------

function inlineToSpans(nodes, keygen, inheritedMarks = [], markDefs = [], images = []) {
  const spans = []
  const push = (text, marks) => {
    if (text == null || text === '') return
    const last = spans[spans.length - 1]
    const sameMarks =
      last && last.marks.length === marks.length && last.marks.every((m, i) => m === marks[i])
    if (sameMarks) last.text += text
    else spans.push({ _type: 'span', _key: keygen(), text, marks: [...marks] })
  }

  const visit = (list, marks) => {
    for (const node of list || []) {
      switch (node.type) {
        case 'text':
          push(node.value, marks)
          break
        case 'inlineCode':
          push(node.value, [...marks, 'code'])
          break
        case 'strong':
          visit(node.children, [...marks, 'strong'])
          break
        case 'emphasis':
          visit(node.children, [...marks, 'em'])
          break
        case 'link': {
          const key = keygen()
          markDefs.push({ _key: key, _type: 'link', href: node.url })
          visit(node.children, [...marks, key])
          break
        }
        case 'break':
          push('\n', marks)
          break
        case 'image':
          images.push({ src: node.url, alt: node.alt || '' })
          break
        default:
          if (Array.isArray(node.children)) visit(node.children, marks)
          else if (typeof node.value === 'string') push(node.value, marks)
      }
    }
  }

  visit(nodes, inheritedMarks)
  return { spans, markDefs, images }
}

// ---------------------------------------------------------------------------
// block markdown -> Portable Text
// ---------------------------------------------------------------------------

const headingStyle = (depth) => (depth >= 3 ? 'h3' : 'h2')

function textBlock({ keygen, style, listItem, level, children, markDefs }) {
  const block = { _type: 'block', _key: keygen(), style }
  if (listItem) {
    block.listItem = listItem
    block.level = level ?? 1
  }
  block.children = children
  block.markDefs = markDefs || []
  return block
}

function convertParagraph(node, keygen) {
  const children = node.children || []
  const markDefs = []
  const images = []
  const { spans } = inlineToSpans(children, keygen, [], markDefs, images)
  const hasText = spans.some((s) => s.text.trim() !== '')

  const out = []
  if (hasText) out.push(textBlock({ keygen, style: 'normal', children: spans, markDefs }))
  for (const image of images) {
    out.push(set({ _type: 'mediaFull', _key: keygen(), src: image.src, alt: image.alt }))
  }
  return out
}

function convertList(node, keygen, level) {
  const listItem = node.ordered ? 'number' : 'bullet'
  const out = []
  for (const item of node.children || []) {
    for (const child of item.children || []) {
      if (child.type === 'paragraph') {
        const markDefs = []
        const images = []
        const { spans } = inlineToSpans(child.children, keygen, [], markDefs, images)
        if (spans.length) {
          out.push(textBlock({ keygen, style: 'normal', listItem, level, children: spans, markDefs }))
        }
        for (const image of images) {
          out.push(set({ _type: 'mediaFull', _key: keygen(), src: image.src, alt: image.alt }))
        }
      } else if (child.type === 'list') {
        out.push(...convertList(child, keygen, level + 1))
      } else {
        out.push(...convertBlock(child, keygen))
      }
    }
  }
  return out
}

function convertBlockquote(node, keygen) {
  const out = []
  for (const child of node.children || []) {
    if (child.type === 'paragraph') {
      const markDefs = []
      const { spans } = inlineToSpans(child.children, keygen, [], markDefs)
      if (spans.length) out.push(textBlock({ keygen, style: 'blockquote', children: spans, markDefs }))
    } else {
      out.push(...convertBlock(child, keygen))
    }
  }
  return out
}

function convertBlock(node, keygen) {
  switch (node.type) {
    case 'heading':
      return [
        textBlock({
          keygen,
          style: headingStyle(node.depth),
          children: inlineToSpans(node.children, keygen).spans,
          markDefs: [],
        }),
      ]
    case 'paragraph':
      return convertParagraph(node, keygen)
    case 'list':
      return convertList(node, keygen, 1)
    case 'blockquote':
      return convertBlockquote(node, keygen)
    case 'thematicBreak':
      return [{ _type: 'divider', _key: keygen() }]
    case 'html':
      warnings.push(`dropped raw html: ${collapse(node.value).slice(0, 60)}`)
      return []
    case 'mdxFlowExpression':
    case 'mdxjsEsm':
      return [] // comments, imports, exports — not content
    default:
      if (Array.isArray(node.children)) {
        const out = []
        for (const child of node.children) out.push(...convertBlock(child, keygen))
        return out
      }
      return []
  }
}

function markdownToPortableText(source) {
  const keygen = makeKeyGen()
  const tree = processor.parse(source)
  const blocks = []
  for (const node of tree.children) blocks.push(...convertBlock(node, keygen))
  return blocks
}

// ---------------------------------------------------------------------------
// run
// ---------------------------------------------------------------------------

const files = readdirSync(BLOG_DIR)
  .filter((f) => f.endsWith('.md'))
  .sort()

const lines = files.map((file) => {
  const slug = basename(file, '.md')
  const raw = readFileSync(join(BLOG_DIR, file), 'utf8')
  const { data, body } = parseFrontmatter(raw)
  if (!data.title || !data.description || !data.pubDate) {
    throw new Error(`${file} is missing required frontmatter (title/description/pubDate)`)
  }
  const doc = set({
    _id: `blog-${slug}`,
    _type: 'blogPost',
    title: data.title,
    slug: { _type: 'slug', current: slug },
    description: data.description,
    pubDate: data.pubDate,
    bundledCover: data.cover,
    draft: data.draft === 'true',
    body: markdownToPortableText(body),
  })
  return doc
})

writeFileSync(SEED_PATH, lines.map((d) => JSON.stringify(d)).join('\n') + '\n', 'utf8')

// ---------------------------------------------------------------------------
// validation
// ---------------------------------------------------------------------------

const written = readFileSync(SEED_PATH, 'utf8')
  .split('\n')
  .map((l) => l.trim())
  .filter(Boolean)

console.log(`Wrote ${written.length} documents to studio/seed/blog.ndjson`)
const overall = new Map()
for (const line of written) {
  const doc = JSON.parse(line)
  const counts = {}
  for (const block of doc.body) counts[block._type] = (counts[block._type] ?? 0) + 1
  for (const [type, n] of Object.entries(counts)) overall.set(type, (overall.get(type) ?? 0) + n)
  const summary = Object.entries(counts).map(([t, n]) => `${t}:${n}`).join('  ')
  console.log(`  ${String(doc.slug.current).padEnd(34)} ${String(doc.body.length).padStart(3)} blocks  ${summary}`)
}
console.log('\nTotals by _type:')
for (const [type, n] of [...overall.entries()].sort()) console.log(`  ${type}: ${n}`)
if (warnings.length) {
  console.log('\nWarnings:')
  for (const w of [...new Set(warnings)]) console.log(`  - ${w}`)
}
