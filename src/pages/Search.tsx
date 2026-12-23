import { useMemo, useState, type FormEvent } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import searchData from 'virtual:posts-search-index'
import { searchPosts } from '../lib/search'
import { postPath } from '../lib/posts'
import { formatIsoDate } from '../lib/format'

export function Search() {
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.get('q') ?? ''
  const [input, setInput] = useState(query)

  const results = useMemo(() => searchPosts(query, searchData), [query])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    setSearchParams(input.trim() ? { q: input.trim() } : {})
    setInput(input.trim())
  }

  return (
    <div className="page">
      <header className="page__head">
        <h1 className="page__title">搜索</h1>
        <p className="page__desc">在标题、摘要、标签与正文中检索，多个词用空格分隔。</p>
      </header>

      <form className="search-form" role="search" onSubmit={submit}>
        <input
          type="search"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="输入关键词…"
          aria-label="搜索关键词"
          autoFocus
        />
        <button type="submit">搜索</button>
      </form>

      {query ? (
        <p className="search-meta">
          “{query}” 找到 {results.length} 条结果
        </p>
      ) : (
        <p className="search-meta">输入关键词开始搜索。</p>
      )}

      {results.length > 0 && (
        <ol className="search-results">
          {results.map(({ post, snippet }) => (
            <li key={post.slug} className="search-result">
              <Link to={postPath(post.slug)} className="search-result__title">
                {post.title}
              </Link>
              <p className="search-result__meta">
                {formatIsoDate(post.date)}
                <span className="dot">·</span>
                {post.readingMinutes} 分钟阅读
              </p>
              {snippet && <p className="search-result__snippet">{snippet}</p>}
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
