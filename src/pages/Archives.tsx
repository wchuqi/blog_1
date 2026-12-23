import { Link } from 'react-router-dom'
import { allPosts, getArchives, postPath } from '../lib/posts'
import { formatIsoDate } from '../lib/format'

export function Archives() {
  const archives = getArchives()
  return (
    <div className="page">
      <header className="page__head">
        <h1 className="page__title">归档</h1>
        <p className="page__desc">共 {allPosts.length} 篇，按年份归类。</p>
      </header>
      {archives.length === 0 ? (
        <p className="empty">还没有文章。</p>
      ) : (
        <div className="archives">
          {archives.map(({ year, posts }) => (
            <section key={year} className="archive-group">
              <h2 className="archive-group__year">{year}</h2>
              <ul className="archive-group__list">
                {posts.map((post) => (
                  <li key={post.slug} className="archive-group__item">
                    <time dateTime={post.date}>{formatIsoDate(post.date)}</time>
                    <Link to={postPath(post.slug)}>{post.title}</Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
