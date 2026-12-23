import GithubSlugger from 'github-slugger'
import indexData from 'virtual:posts-index'
import type { Post } from './types'

const INDEXED_DIRS = new Set(['node_modules', 'dist', 'public', 'src', 'scripts'])

function isPostRel(rel: string): boolean {
  const normalized = rel.replace(/^\/+/, '')
  if (!normalized.toLowerCase().endsWith('.md')) return false
  if (normalized.toLowerCase() === 'readme.md') return false
  return normalized.split('/').every((segment, index, segments) => {
    if (index === segments.length - 1) return !segment.startsWith('.')
    return !segment.startsWith('.') && !INDEXED_DIRS.has(segment)
  })
}

function slugFromKey(key: string): string {
  return key.replace(/^\/+/, '').replace(/\.md$/i, '')
}

const allLoaders = import.meta.glob<string>(
  [
    '/**/*.md',
    '!/README.md',
    '!/node_modules/**',
    '!/dist/**',
    '!/public/**',
    '!/src/**',
    '!/scripts/**',
    '!/.github/**',
    '!/.kn/**',
  ],
  {
    query: '?raw',
    import: 'default',
  }
)

const loaderBySlug = new Map(
  Object.entries(allLoaders)
    .filter(([file]) => isPostRel(file))
    .map(([file, load]) => [slugFromKey(file), load])
)

const contentCache = new Map<string, Promise<string>>()

function stripFrontmatter(raw: string): string {
  return raw
    .replace(/^\uFEFF/, '')
    .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '')
}

export function getPostContent(slug: string): Promise<string | undefined> {
  const loader = loaderBySlug.get(slug)
  if (!loader) return Promise.resolve(undefined)
  if (!contentCache.has(slug)) {
    contentCache.set(slug, loader().then(stripFrontmatter))
  }
  return contentCache.get(slug)!
}

export function normalizeSlug(slug: string | undefined): string {
  if (!slug) return ''
  let value = slug.replace(/^\/+|\/+$/g, '')
  try {
    value = decodeURIComponent(value)
  } catch {
    // 非法百分号编码按原样查找
  }
  return value
}

function dateValue(date: string): number {
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(date) ? `${date}T00:00:00` : date.replace(' ', 'T')
  const time = new Date(normalized).getTime()
  return Number.isNaN(time) ? 0 : time
}

const parsedPosts: Post[] = [...indexData]
  .filter((post) => (import.meta.env.PROD ? !post.draft : true))
  .sort((a, b) => {
    if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1
    return dateValue(b.date) - dateValue(a.date)
  })

/** 对外文章列表（生产环境隐藏草稿） */
export const allPosts: Post[] = parsedPosts

export function getPost(slug: string | undefined): Post | undefined {
  const normalized = normalizeSlug(slug)
  return parsedPosts.find((post) => post.slug === normalized)
}

/** 把 slug 编码成可用于链接的路径（保留目录层级） */
export function postPath(slug: string): string {
  return `/posts/${slug
    .split('/')
    .map((part) => encodeURIComponent(part))
    .join('/')}`
}

function findPostByTarget(target: string): Post | undefined {
  const normalized = target
    .trim()
    .replace(/^\/+/, '')
    .replace(/^posts\//, '')
    .replace(/\.md$/i, '')
  const decoded = normalizeSlug(normalized)
  return (
    parsedPosts.find((post) => post.slug === decoded) ??
    parsedPosts.find((post) => post.title === target.trim()) ??
    parsedPosts.find((post) => post.slug.endsWith(`/${decoded}`))
  )
}

/** 把 KN 常见的 [[双链]] 转成站内 Markdown 链接；找不到目标时保留为纯文本 */
export function resolveWikiLinks(body: string, currentSlug: string): string {
  return body.replace(
    /\[\[([^\]|#]+)(?:#([^\]|]+))?(?:\|([^\]]+))?\]\]/g,
    (_match, rawTarget: string, _anchor: string | undefined, alias: string | undefined) => {
      const target = rawTarget.trim()
      const post = findPostByTarget(target)
      if (!post || post.slug === currentSlug) return alias?.trim() || target
      return `[${alias?.trim() || target}](${postPath(post.slug)})`
    }
  )
}

/**
 * 把文章正文里的相对 .md 链接解析成站内文章路由。
 * 返回 undefined 表示保持原链接。
 */
export function resolveMarkdownHref(currentSlug: string, href: string | undefined): string | undefined {
  if (!href) return href
  const value = href.trim()
  if (!value || /^([a-z][a-z\d+.-]*:|\/\/|#)/i.test(value)) return href

  const suffixIndex = value.search(/[?#]/)
  const pathPart = suffixIndex >= 0 ? value.slice(0, suffixIndex) : value
  const suffix = suffixIndex >= 0 ? value.slice(suffixIndex) : ''
  let decodedPath = pathPart
  try {
    decodedPath = decodeURIComponent(pathPart)
  } catch {
    // 保留原始路径
  }
  if (!decodedPath.toLowerCase().endsWith('.md')) return href

  let target: string
  if (decodedPath.startsWith('/')) {
    const withoutPosts = decodedPath.replace(/^\/posts\//, '').replace(/^\/+/, '')
    target = withoutPosts
  } else {
    const base = currentSlug.split('/').slice(0, -1)
    for (const part of decodedPath.split('/')) {
      if (!part || part === '.') continue
      if (part === '..') base.pop()
      else base.push(part)
    }
    target = base.join('/')
  }
  target = target.replace(/\.md$/i, '')

  const post = findPostByTarget(target)
  return post ? `${postPath(post.slug)}${suffix}` : href
}

export function getTags(): { tag: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const post of allPosts) {
    for (const tag of post.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1)
  }
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'zh-CN'))
}

export function getPostsByTag(tag: string): Post[] {
  return allPosts.filter((post) => post.tags.includes(tag))
}

export function getArchives(): { year: string; posts: Post[] }[] {
  const groups = new Map<string, Post[]>()
  for (const post of allPosts) {
    const match = post.date.match(/^(\d{4})/)
    const year = match ? match[1] : '未分类'
    const list = groups.get(year) ?? []
    list.push(post)
    groups.set(year, list)
  }
  return [...groups.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([year, posts]) => ({ year, posts }))
}

export interface TocItem {
  id: string
  text: string
  depth: number
}

function plainHeading(text: string): string {
  return text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`~]/g, '')
    .trim()
}

export function extractToc(body: string): TocItem[] {
  const slugger = new GithubSlugger()
  const items: TocItem[] = []
  let inFence = false
  for (const rawLine of body.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (line.startsWith('```')) {
      inFence = !inFence
      continue
    }
    if (inFence) continue
    const match = line.match(/^(#{2,4})\s+(.+?)\s*#*$/)
    if (!match) continue
    const text = plainHeading(match[2])
    if (!text) continue
    items.push({ id: slugger.slug(text), text, depth: match[1].length })
  }
  return items
}
