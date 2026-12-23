import { allPosts } from './posts'
import type { Post, SearchDoc } from './types'

export interface SearchResult {
  post: Post
  score: number
  snippet: string
}

function occurrences(haystack: string, needle: string): number {
  if (!needle) return 0
  let count = 0
  let from = 0
  while (true) {
    const index = haystack.indexOf(needle, from)
    if (index < 0) break
    count += 1
    from = index + needle.length
  }
  return count
}

function makeSnippet(text: string, terms: string[]): string {
  const lower = text.toLowerCase()
  const at = Math.min(
    ...terms.map((term) => {
      const index = lower.indexOf(term)
      return index < 0 ? Number.MAX_SAFE_INTEGER : index
    })
  )
  if (!Number.isFinite(at) || at === Number.MAX_SAFE_INTEGER) {
    return text.slice(0, 100) + (text.length > 100 ? '…' : '')
  }
  const start = Math.max(0, at - 36)
  const end = Math.min(text.length, at + 96)
  return `${start > 0 ? '…' : ''}${text.slice(start, end)}${end < text.length ? '…' : ''}`
}

export function searchPosts(query: string, docs: SearchDoc[]): SearchResult[] {
  const terms = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
  if (terms.length === 0) return []

  const bodyBySlug = new Map(docs.map((doc) => [doc.slug, doc.text]))
  const results: SearchResult[] = []

  for (const post of allPosts) {
    const title = post.title.toLowerCase()
    const description = post.description.toLowerCase()
    const tags = post.tags.join(' ').toLowerCase()
    const body = bodyBySlug.get(post.slug) ?? ''
    const bodyLower = body.toLowerCase()
    const haystack = `${title} ${description} ${tags} ${bodyLower}`
    if (!terms.every((term) => haystack.includes(term))) continue

    let score = 0
    for (const term of terms) {
      score += occurrences(title, term) * 12
      score += occurrences(description, term) * 4
      score += occurrences(tags, term) * 5
      score += Math.min(occurrences(bodyLower, term), 20)
    }
    results.push({ post, score, snippet: makeSnippet(body || post.description, terms) })
  }

  return results.sort((a, b) => b.score - a.score || b.post.date.localeCompare(a.post.date))
}
