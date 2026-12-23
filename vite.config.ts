import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('.', import.meta.url))
const INDEX_ID = 'virtual:posts-index'
const SEARCH_ID = 'virtual:posts-search-index'

/** 应用自身占用的目录，以及常规忽略目录，都不当作博客文章扫描 */
const EXCLUDED_DIRS = new Set([
  'node_modules',
  'dist',
  'public',
  'src',
  'scripts',
])
const EXCLUDED_FILES = new Set(['readme.md'])

interface Frontmatter {
  [key: string]: string | string[] | boolean
}

interface PostMeta {
  slug: string
  title: string
  date: string
  description: string
  tags: string[]
  pinned: boolean
  draft: boolean
  words: number
  readingMinutes: number
}

function toPosix(file: string): string {
  return file.split(path.sep).join('/')
}

function isPostRel(rel: string): boolean {
  const normalized = rel.replace(/^\/+/, '')
  if (!normalized.toLowerCase().endsWith('.md')) return false
  if (EXCLUDED_FILES.has(normalized.toLowerCase())) return false
  const segments = normalized.split('/')
  return segments.every((segment, index) => {
    if (index === segments.length - 1) {
      return !segment.startsWith('.')
    }
    return !segment.startsWith('.') && !EXCLUDED_DIRS.has(segment)
  })
}

function parseScalar(raw: string): string | boolean {
  const value = raw.trim()
  if (value === 'true' || value === 'false') return value === 'true'
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1)
  }
  return value
}

/** 够用的 YAML 子集：`key: value`、`key: [a, b]`、`key:\n  - a` */
function parseFrontmatter(text: string): Frontmatter {
  const attrs: Frontmatter = {}
  let listKey: string | null = null
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const listItem = line.match(/^-\s+(.*)$/)
    if (listItem && listKey) {
      const current = attrs[listKey]
      if (Array.isArray(current)) current.push(String(parseScalar(listItem[1])))
      continue
    }
    const pair = line.match(/^([A-Za-z][\w-]*):\s*(.*)$/)
    if (!pair) continue
    const key = pair[1]
    const rest = pair[2].trim()
    if (rest === '') {
      attrs[key] = []
      listKey = key
    } else if (rest.startsWith('[') && rest.endsWith(']')) {
      attrs[key] = rest
        .slice(1, -1)
        .split(',')
        .map((item) => String(parseScalar(item)).trim())
        .filter(Boolean)
      listKey = null
    } else {
      attrs[key] = parseScalar(rest)
      listKey = null
    }
  }
  return attrs
}

function splitFrontmatter(raw: string): { attrs: Frontmatter; body: string } {
  const text = raw.replace(/^\uFEFF/, '')
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/)
  if (!match) return { attrs: {}, body: text }
  return { attrs: parseFrontmatter(match[1]), body: text.slice(match[0].length) }
}

function stripInlineMarkdown(text: string): string {
  return text
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_m, target: string, alias?: string) => alias || target)
    .replace(/[*_`~>#]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function firstHeading(body: string): string {
  for (const line of body.split(/\r?\n/)) {
    if (!line.trim()) continue
    const match = line.trim().match(/^#\s+(.+)$/)
    return match ? stripInlineMarkdown(match[1]) : ''
  }
  return ''
}

function firstParagraph(body: string): string {
  const lines = body.split(/\r?\n/)
  const collected: string[] = []
  let inFence = false
  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (line.startsWith('```')) {
      inFence = !inFence
      continue
    }
    if (inFence) continue
    if (!line) {
      if (collected.length > 0) break
      continue
    }
    if (/^(#{1,6}\s|>|\||[-*+]\s|\d+\.\s|<)/.test(line)) {
      if (collected.length > 0) break
      continue
    }
    collected.push(line)
  }
  const text = stripInlineMarkdown(collected.join(' '))
  return text.length > 110 ? `${text.slice(0, 110)}…` : text
}

function countWords(text: string): number {
  const chinese = text.match(/[\u3400-\u9fff]/g)?.length ?? 0
  const latin = text.match(/[A-Za-z0-9]+/g)?.length ?? 0
  return chinese + latin
}

function textForSearch(body: string): string {
  return body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#>*`_~|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function stringAttr(attrs: Frontmatter, key: string): string {
  const value = attrs[key]
  return typeof value === 'string' ? value.trim() : ''
}

function boolAttr(attrs: Frontmatter, key: string): boolean {
  const value = attrs[key]
  return value === true || value === 'true'
}

function normalizeTags(attrs: Frontmatter): string[] {
  const value = attrs.tags
  if (Array.isArray(value)) return value.map((t) => t.trim()).filter(Boolean)
  if (typeof value === 'string' && value.trim()) {
    return value
      .split(/[,，]/)
      .map((t) => t.trim())
      .filter(Boolean)
  }
  return []
}

function gitLastDate(rel: string): string {
  try {
    const out = execFileSync('git', ['log', '-1', '--format=%cI', '--', rel], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
    return out
  } catch {
    return ''
  }
}

function scanPosts(): { meta: PostMeta[]; search: { slug: string; text: string }[] } {
  const files: string[] = []
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name)
      const rel = toPosix(path.relative(ROOT, full))
      if (entry.isDirectory()) {
        if (entry.name.startsWith('.') || EXCLUDED_DIRS.has(entry.name)) continue
        walk(full)
      } else if (entry.isFile() && isPostRel(rel)) {
        files.push(rel)
      }
    }
  }
  walk(ROOT)

  const meta: PostMeta[] = []
  const search: { slug: string; text: string }[] = []

  for (const rel of files.sort()) {
    const raw = fs.readFileSync(path.join(ROOT, rel), 'utf8')
    const { attrs, body } = splitFrontmatter(raw)
    const slug = rel.replace(/\.md$/i, '')
    const filename = path.basename(rel).replace(/\.md$/i, '')
    const title = stringAttr(attrs, 'title') || firstHeading(body) || filename
    const statDate = fs.statSync(path.join(ROOT, rel)).mtime.toISOString()
    const date = stringAttr(attrs, 'date') || gitLastDate(rel) || statDate
    const frontTags = normalizeTags(attrs)
    const folderTags = rel.split('/').slice(0, -1)
    const tags = frontTags.length > 0 ? frontTags : folderTags
    const description = stringAttr(attrs, 'description') || firstParagraph(body)
    const plain = textForSearch(body)
    const words = countWords(`${title} ${plain}`)
    meta.push({
      slug,
      title,
      date,
      description,
      tags,
      pinned: boolAttr(attrs, 'pinned'),
      draft: boolAttr(attrs, 'draft'),
      words,
      readingMinutes: Math.max(1, Math.round(words / 400)),
    })
    if (!boolAttr(attrs, 'draft')) {
      search.push({ slug, text: plain.slice(0, 60000) })
    }
  }
  return { meta, search }
}

function postsIndexPlugin(): Plugin {
  let cache: ReturnType<typeof scanPosts> | null = null
  const data = () => (cache ??= scanPosts())

  return {
    name: 'posts-index',
    resolveId(id) {
      if (id === INDEX_ID) return INDEX_ID
      if (id === SEARCH_ID) return SEARCH_ID
    },
    load(id) {
      if (id === INDEX_ID) return `export default ${JSON.stringify(data().meta)}`
      if (id === SEARCH_ID) return `export default ${JSON.stringify(data().search)}`
    },
    configureServer(server) {
      const invalidate = () => {
        cache = null
        for (const id of [INDEX_ID, SEARCH_ID]) {
          const mod = server.moduleGraph.getModuleById(id)
          if (mod) server.moduleGraph.invalidateModule(mod)
        }
        server.ws.send({ type: 'full-reload' })
      }
      const onFile = (file: string) => {
        const rel = toPosix(path.relative(ROOT, file))
        if (isPostRel(rel)) invalidate()
      }
      server.watcher.on('add', onFile)
      server.watcher.on('change', onFile)
      server.watcher.on('unlink', onFile)
    },
  }
}

/** GitHub Pages 对未知路径返回 404.html：复制一份 index.html 作为 SPA 回退 */
function spaFallbackPlugin(): Plugin {
  return {
    name: 'spa-fallback',
    closeBundle() {
      const outDir = path.resolve(ROOT, 'dist')
      const indexFile = path.join(outDir, 'index.html')
      if (fs.existsSync(indexFile)) {
        fs.copyFileSync(indexFile, path.join(outDir, '404.html'))
      }
    },
  }
}

export default defineConfig(({ command }) => ({
  base: process.env.BASE_PATH || (command === 'build' ? '/blog_1/' : '/'),
  plugins: [react(), postsIndexPlugin(), spaFallbackPlugin()],
  server: {
    port: 5173,
    open: false,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          markdown: ['react-markdown', 'remark-gfm', 'rehype-slug', 'rehype-highlight'],
        },
      },
    },
  },
}))
