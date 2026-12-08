// One-time migration: convert the MDX case-study bodies in
// src/content/projects/*.mdx into Sanity Portable Text and rewrite
// studio/seed/projects.ndjson with metadata + body for every project.
//
// Re-runnable: it always regenerates the ndjson from the .mdx files (the
// backup) and the existing seed's metadata. It never touches the .mdx files.
//
// Run:  node scripts/migrate-bodies.mjs

import { createProcessor } from '@mdx-js/mdx'
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { join, basename } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = fileURLToPath(new URL('.', import.meta.url))
const ROOT = join(HERE, '..')
const PROJECTS_DIR = join(ROOT, 'src/content/projects')
const SEED_PATH = join(ROOT, 'studio/seed/projects.ndjson')

const processor = createProcessor()
const warnings = []

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

const stripFrontmatter = (src) => src.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '')
const collapse = (value) => String(value ?? '').replace(/\s+/g, ' ')
const stripTags = (value) => String(value ?? '').replace(/<[^>]+>/g, '')

const makeKeyGen = () => {
  let n = 0
  return () => `k${n++}`
}

// Drop keys whose value is undefined; preserves insertion order.
const set = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined))

function walkAll(node, cb) {
  cb(node)
  for (const child of node.children || []) walkAll(child, cb)
}

function deepFind(nodes, predicate) {
  let found
  for (const node of nodes || []) {
    walkAll(node, (n) => {
      if (!found && predicate(n)) found = n
    })
    if (found) break
  }
  return found
}

function deepFindAll(node, predicate) {
  const out = []
  walkAll(node, (n) => {
    if (predicate(n)) out.push(n)
  })
  return out
}

// The one place we evaluate a JSX attribute expression. Only called on literal
// expressions pulled from the MDX source (arrays/objects/strings/numbers).
function evalExpr(source) {
  return new Function(`return (${source})`)()
}

// Read an attribute value. Strings come through as strings; `{ ... }`
// expressions are evaluated to a real JS value; boolean attributes -> true.
function attrRaw(attributes, name) {
  const attribute = (attributes || []).find((a) => a.name === name)
  if (!attribute) return undefined
  if (attribute.value == null) return true
  if (typeof attribute.value === 'string') return attribute.value
  if (attribute.value.type === 'mdxJsxAttributeValueExpression') {
    try {
      return evalExpr(attribute.value.value.trim())
    } catch (error) {
      warnings.push(`could not evaluate attribute ${name}={...}: ${error.message}`)
      return undefined
    }
  }
  return undefined
}

const classNames = (node) => {
  const raw = attrRaw(node.attributes, 'class') ?? attrRaw(node.attributes, 'className')
  return raw && typeof raw === 'string' ? raw.split(/\s+/).filter(Boolean) : []
}

// Flatten any subtree to its plain text.
function textContent(node) {
  if (!node) return ''
  if (node.type === 'text' || node.type === 'inlineCode') return node.value
  if (Array.isArray(node.children)) return node.children.map(textContent).join('')
  if (typeof node.value === 'string') return node.value
  return ''
}

// Build a nested array member. Sanity requires a unique `_key` on every array
// item (including nested ones), so each entry gets one here.
const pickItems = (items, keys, keygen) => {
  if (!Array.isArray(items)) return []
  return items.map((item) =>
    set({ _key: keygen(), ...Object.fromEntries(keys.map((k) => [k, item?.[k]])) }),
  )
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
          if (node.type === 'mdxJsxTextElement' && node.name) {
            // Inline JSX element — flatten its text (best effort).
            push(textContent(node), marks)
          } else if (Array.isArray(node.children)) {
            visit(node.children, marks)
          } else if (typeof node.value === 'string') {
            push(node.value, marks)
          }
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
  const meaningful = children.filter((c) => !(c.type === 'text' && c.value.trim() === ''))

  // Standalone <a class="pill">…</a> -> ctaLink
  if (meaningful.length === 1 && meaningful[0].type === 'mdxJsxTextElement' && meaningful[0].name === 'a' && classNames(meaningful[0]).includes('pill')) {
    const a = meaningful[0]
    return [
      set({
        _type: 'ctaLink',
        _key: keygen(),
        href: attrRaw(a.attributes, 'href'),
        label: collapse(textContent(a)).trim(),
      }),
    ]
  }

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

// ---------------------------------------------------------------------------
// JSX components + raw HTML -> custom object blocks
// ---------------------------------------------------------------------------

function convertComponent(node, keygen) {
  const name = node.name
  const classes = classNames(node)
  const attr = (n) => attrRaw(node.attributes, n)

  switch (name) {
    case 'MediaFull':
      return [
        set({
          _type: 'mediaFull',
          _key: keygen(),
          src: attr('src'),
          alt: attr('alt'),
          caption: attr('caption'),
          width: attr('width'),
          poster: attr('poster'),
        }),
      ]
    case 'MediaGrid':
      return [
        set({
          _type: 'mediaGrid',
          _key: keygen(),
          cols: attr('cols'),
          width: attr('width'),
          items: pickItems(attr('items'), ['src', 'alt', 'caption', 'poster'], keygen),
        }),
      ]
    case 'Gallery':
      return [
        set({
          _type: 'mediaGallery',
          _key: keygen(),
          width: attr('width'),
          items: pickItems(attr('items'), ['src', 'alt'], keygen),
        }),
      ]
    case 'Quote':
      return [
        set({
          _type: 'quote',
          _key: keygen(),
          text: collapse(stripTags(textContent(node))).trim(),
          cite: attr('cite'),
        }),
      ]
    case 'Metrics':
      return [
        set({
          _type: 'metrics',
          _key: keygen(),
          width: attr('width'),
          items: pickItems(attr('items'), ['value', 'label'], keygen),
        }),
      ]
    case 'ColorPalette':
      return [
        set({
          _type: 'colorPalette',
          _key: keygen(),
          width: attr('width'),
          colors: pickItems(attr('colors'), ['hex', 'name'], keygen),
        }),
      ]
    case 'TypeSpecimen':
      return [
        set({
          _type: 'typeSpecimen',
          _key: keygen(),
          width: attr('width'),
          items: pickItems(attr('items'), ['name', 'sample', 'note', 'font'], keygen),
        }),
      ]
    case 'LogoGrid':
      return [
        set({
          _type: 'logoGrid',
          _key: keygen(),
          width: attr('width'),
          items: pickItems(attr('items'), ['src', 'label', 'bg'], keygen),
        }),
      ]
    case 'StoreBadges':
      return [
        set({
          _type: 'storeBadges',
          _key: keygen(),
          items: pickItems(attr('items'), ['src', 'alt', 'caption'], keygen),
        }),
      ]
    case 'ProtoEmbed':
      return [
        set({
          _type: 'protoEmbed',
          _key: keygen(),
          src: attr('src'),
          title: attr('title'),
          width: attr('width'),
          ratio: attr('ratio'),
          caption: attr('caption'),
        }),
      ]
  }

  // Raw HTML elements (parsed by MDX as JSX with a lowercase tag name).
  if (name === 'figure' && classes.includes('cs-portrait')) {
    const img = deepFind([node], (n) => n.name === 'img')
    const figcaption = deepFind([node], (n) => n.name === 'figcaption')
    return [
      set({
        _type: 'portrait',
        _key: keygen(),
        src: attrRaw(img?.attributes, 'src'),
        alt: attrRaw(img?.attributes, 'alt'),
        caption: figcaption ? collapse(textContent(figcaption)).trim() : undefined,
      }),
    ]
  }

  if (name === 'div' && classes.includes('cs-grid')) {
    const items = []
    for (const figure of (node.children || []).filter((c) => c.name === 'figure')) {
      const img = deepFind([figure], (n) => n.name === 'img')
      const figcaption = deepFind([figure], (n) => n.name === 'figcaption')
      items.push(
        set({
          _key: keygen(),
          src: attrRaw(img?.attributes, 'src'),
          alt: attrRaw(img?.attributes, 'alt'),
          caption: figcaption ? collapse(textContent(figcaption)).trim() : undefined,
        }),
      )
    }
    return [set({ _type: 'mediaGrid', _key: keygen(), cols: 3, items })]
  }

  if (name === 'div' && classes.includes('cs-image-placeholder')) {
    const paragraphs = deepFindAll(node, (n) => n.name === 'p')
    const read = (suffix) => {
      const el = paragraphs.find((p) => classNames(p).includes(`cs-image-placeholder__${suffix}`))
      return el ? collapse(textContent(el)).trim() : undefined
    }
    let caption = read('caption')
    // The PortableBody renderer prepends "Caption: " itself.
    if (caption) caption = caption.replace(/^Caption:\s*/i, '')
    return [
      set({
        _type: 'imagePlaceholder',
        _key: keygen(),
        label: read('label'),
        desc: read('desc'),
        caption,
      }),
    ]
  }

  if (name === 'a' && classes.includes('pill')) {
    return [set({ _type: 'ctaLink', _key: keygen(), href: attr('href'), label: collapse(textContent(node)).trim() })]
  }

  warnings.push(`dropped unmatched JSX/HTML element <${name}${classes.length ? ` class="${classes.join(' ')}"` : ''}>`)
  return []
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
    case 'mdxJsxFlowElement':
    case 'mdxJsxTextElement':
      return convertComponent(node, keygen)
    case 'mdxFlowExpression':
    case 'mdxjsEsm':
      return [] // comments, imports, exports — not content
    case 'html':
      warnings.push('dropped raw html node')
      return []
    default:
      if (Array.isArray(node.children)) {
        const out = []
        for (const child of node.children) out.push(...convertBlock(child, keygen))
        return out
      }
      return []
  }
}

function mdxToPortableText(source) {
  const keygen = makeKeyGen()
  const tree = processor.parse(stripFrontmatter(source))
  const blocks = []
  for (const node of tree.children) blocks.push(...convertBlock(node, keygen))
  return blocks
}

// ---------------------------------------------------------------------------
// run
// ---------------------------------------------------------------------------

const mdxFiles = readdirSync(PROJECTS_DIR)
  .filter((f) => f.endsWith('.mdx'))
  .sort()

// Empirical check: confirm the parser yields MDX JSX nodes for one file.
const sampleTree = processor.parse(stripFrontmatter(readFileSync(join(PROJECTS_DIR, mdxFiles[0]), 'utf8')))
console.log(`Parser check (${mdxFiles[0]}) — top-level node types:`)
console.log('  ' + sampleTree.children.map((n) => n.type).join(', '))

const seedLines = readFileSync(SEED_PATH, 'utf8')
  .split('\n')
  .map((l) => l.trim())
  .filter(Boolean)

const bodyBySlug = new Map()
for (const file of mdxFiles) {
  const slug = basename(file, '.mdx')
  const blocks = mdxToPortableText(readFileSync(join(PROJECTS_DIR, file), 'utf8'))
  bodyBySlug.set(slug, blocks)
}

const outLines = seedLines.map((line) => {
  const doc = JSON.parse(line)
  const slug = doc.slug?.current
  const body = bodyBySlug.get(slug)
  if (!body) throw new Error(`No MDX body found for slug "${slug}" (_id ${doc._id})`)
  // Idempotent: if the seed already carries a body (a previous run), drop it so
  // the metadata prefix is preserved byte-for-byte and body is re-appended once.
  const marker = line.indexOf(',"body":')
  const metadata = marker === -1 ? line.slice(0, line.lastIndexOf('}')) : line.slice(0, marker)
  return `${metadata},"body":${JSON.stringify(body)}}`
})

writeFileSync(SEED_PATH, outLines.join('\n') + '\n', 'utf8')

// ---------------------------------------------------------------------------
// validation
// ---------------------------------------------------------------------------

const written = readFileSync(SEED_PATH, 'utf8')
  .split('\n')
  .map((l) => l.trim())
  .filter(Boolean)

console.log(`\nWrote ${written.length} documents to studio/seed/projects.ndjson`)
console.log('Per-project block counts by _type:')

const overall = new Map()
written.forEach((line, i) => {
  let doc
  try {
    doc = JSON.parse(line)
  } catch (error) {
    throw new Error(`Line ${i + 1} is not valid JSON: ${error.message}`)
  }
  const counts = {}
  for (const block of doc.body) counts[block._type] = (counts[block._type] ?? 0) + 1
  for (const [type, n] of Object.entries(counts)) overall.set(type, (overall.get(type) ?? 0) + n)
  const summary = Object.entries(counts)
    .map(([t, n]) => `${t}:${n}`)
    .join('  ')
  console.log(`  ${String(doc.slug.current).padEnd(24)} ${String(doc.body.length).padStart(3)} blocks  ${summary}`)
})

console.log('\nTotals by _type:')
for (const [type, n] of [...overall.entries()].sort()) console.log(`  ${type}: ${n}`)

if (warnings.length) {
  console.log('\nWarnings:')
  for (const w of [...new Set(warnings)]) console.log(`  - ${w}`)
}

console.log(
  `\n${written.length === seedLines.length ? 'PASS' : 'FAIL'} — ${written.length} lines (expected ${seedLines.length})`,
)
