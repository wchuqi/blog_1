import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeSlug from 'rehype-slug'
import rehypeHighlight from 'rehype-highlight'
import rehypeRaw from 'rehype-raw'
import {
  extractToc,
  getPost,
  getPostContent,
  normalizeSlug,
  resolveMarkdownHref,
  resolveWikiLinks,
  postPath,
} from '../lib/posts'
import { formatDate } from '../lib/format'
import { tagPath } from '../components/PostList'
import { siteConfig } from '../config'
import { NotFound } from './NotFound'

export function PostDetail() {
  const params = useParams<'*'>()
  const slug = normalizeSlug(params['*'])
  const post = getPost(slug)

  const [raw, setRaw] = useState<string | undefined>(undefined)

  useEffect(() => {
    if (!slug) return
    let cancelled = false
    setRaw(undefined)
    getPostContent(slug).then((text) => {
      if (!cancelled) setRaw(text)
    })
    return () => {
      cancelled = true
    }
  }, [slug])

  useEffect(() => {
    if (post) document.title = `${post.title} · ${siteConfig.title}`
    return () => {
      document.title = siteConfig.title
    }
  }, [post])

  const markdown = useMemo(() => (raw ? resolveWikiLinks(raw, slug) : ''), [raw, slug])
  const toc = useMemo(() => (raw ? extractToc(raw) : []), [raw])

  if (!post) return <NotFound />
  if (raw === undefined) {
    return (
      <div className="page page--center">
        <p className="page__desc">正在加载文章…</p>
      </div>
    )
  }

  return (
    <div className="post-page">
      <article className="post">
        <header className="post__head">
          <h1 className="post__title">
            {post.title}
            {post.draft && <span className="post__draft">草稿</span>}
          </h1>
          <p className="post__meta">
            <time dateTime={post.date}>{formatDate(post.date)}</time>
            <span className="dot">·</span>
            <span>{post.readingMinutes} 分钟阅读</span>
            <span className="dot">·</span>
            <span>{post.words} 字</span>
          </p>
          {post.tags.length > 0 && (
            <div className="post__tags">
              {post.tags.map((tag) => (
                <Link key={tag} to={tagPath(tag)} className="tag-chip tag-chip--small">
                  {tag}
                </Link>
              ))}
            </div>
          )}
        </header>

        <div className={`post-layout${toc.length > 0 ? ' post-layout--with-toc' : ''}`}>
          {toc.length > 0 && (
            <aside className="post-toc" aria-label="文章目录">
              <h2 className="post-toc__title">目录</h2>
              <ol className="post-toc__list">
                {toc.map((item) => (
                  <li key={item.id} className={`post-toc__item post-toc__item--d${item.depth}`}>
                    <a href={`#${item.id}`}>{item.text}</a>
                  </li>
                ))}
              </ol>
            </aside>
          )}

          <div className="markdown-body">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              rehypePlugins={[rehypeRaw, rehypeSlug, rehypeHighlight]}
              components={{
                a({ href, children }) {
                  const resolved = resolveMarkdownHref(slug, href)
                  if (resolved && resolved.startsWith('/posts/')) {
                    return <Link to={resolved}>{children}</Link>
                  }
                  const external = !!href && /^https?:\/\//i.test(href)
                  return (
                    <a href={href} target={external ? '_blank' : undefined} rel={external ? 'noreferrer' : undefined}>
                      {children}
                    </a>
                  )
                },
              }}
            >
              {markdown}
            </ReactMarkdown>
          </div>
        </div>

        <footer className="post__foot">
          <Link to="/articles" className="button-link">
            ← 返回全部文章
          </Link>
          <Link to={postPath(post.slug)} className="post__permalink">
            本文链接
          </Link>
        </footer>
      </article>
    </div>
  )
}
