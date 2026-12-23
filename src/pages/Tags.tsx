import { getTags } from '../lib/posts'
import { tagPath } from '../components/PostList'
import { Link } from 'react-router-dom'

export function Tags() {
  const tags = getTags()
  return (
    <div className="page">
      <header className="page__head">
        <h1 className="page__title">标签</h1>
        <p className="page__desc">按标签浏览所有文章。</p>
      </header>
      {tags.length === 0 ? (
        <p className="empty">还没有标签。</p>
      ) : (
        <div className="tag-cloud tag-cloud--large">
          {tags.map(({ tag, count }) => (
            <Link key={tag} to={tagPath(tag)} className="tag-chip">
              {tag}
              <span>{count}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
