import { Link } from 'react-router-dom'
import { postPath } from '../lib/posts'
import { formatIsoDate } from '../lib/format'
import type { Post } from '../lib/types'

export function tagPath(tag: string): string {
  return `/tags/${encodeURIComponent(tag)}`
}

export function PostList({ posts }: { posts: Post[] }) {
  if (posts.length === 0) {
    return <p className="empty">还没有文章。</p>
  }

  return (
    <ol className="post-index">
      {posts.map((post) => (
        <li key={post.slug} className={`post-index__item${post.pinned ? ' post-index__item--pinned' : ''}`}>
          <Link to={postPath(post.slug)} className="post-index__link">
            <time dateTime={post.date} className="post-index__date">
              {formatIsoDate(post.date)}
            </time>
            <div className="post-index__body">
              <h3 className="post-index__title">
                {post.pinned && <span className="post-index__pin">置顶</span>}
                {post.title}
              </h3>
              {post.description && <p className="post-index__desc">{post.description}</p>}
              <p className="post-index__meta">
                <span>{post.readingMinutes} 分钟阅读</span>
                {post.tags.slice(0, 3).map((tag) => (
                  <span key={tag} className="post-index__tag">
                    #{tag}
                  </span>
                ))}
              </p>
            </div>
          </Link>
        </li>
      ))}
    </ol>
  )
}
