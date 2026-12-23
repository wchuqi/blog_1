import { Link } from 'react-router-dom'
import { siteConfig } from '../config'
import { allPosts, getTags, postPath } from '../lib/posts'
import { PostList, tagPath } from '../components/PostList'

export function Home() {
  const tags = getTags()
  const totalWords = allPosts.reduce((sum, post) => sum + post.words, 0)
  const latestPosts = allPosts.slice(0, siteConfig.pageSize)
  const pinned = allPosts.find((post) => post.pinned)

  return (
    <div className="home">
      <section className="home-hero" aria-labelledby="home-title">
        <p className="home-hero__eyebrow">KN 工作空间 · 静态博客</p>
        <h1 id="home-title" className="home-hero__title">
          {siteConfig.title}
        </h1>
        <p className="home-hero__desc">{siteConfig.description}</p>
        <p className="home-hero__meta">
          <span>{allPosts.length} 篇文章</span>
          <span className="dot">·</span>
          <span>
            {totalWords >= 10000
              ? `${(totalWords / 10000).toFixed(1)} 万字`
              : totalWords >= 1000
                ? `${(totalWords / 1000).toFixed(1)} 千字`
                : `${totalWords} 字`}
          </span>
          <span className="dot">·</span>
          <span>{tags.length} 个标签</span>
        </p>
      </section>

      {pinned && (
        <section className="home-pinned" aria-label="置顶文章">
          <Link to={postPath(pinned.slug)} className="home-pinned__card">
            <span className="home-pinned__label">置顶</span>
            <h2>{pinned.title}</h2>
            {pinned.description && <p>{pinned.description}</p>}
          </Link>
        </section>
      )}

      <section className="home-latest" aria-labelledby="latest-title">
        <div className="home-latest__head">
          <h2 id="latest-title" className="home-latest__heading">
            最新文章
          </h2>
          <Link to="/articles" className="home-latest__link">
            全部 {allPosts.length} 篇 →
          </Link>
        </div>
        <PostList posts={latestPosts} />
      </section>

      {tags.length > 0 && (
        <section className="home-tags" aria-labelledby="tags-title">
          <h2 id="tags-title" className="home-latest__heading">
            标签
          </h2>
          <div className="tag-cloud">
            {tags.map(({ tag, count }) => (
              <Link key={tag} to={tagPath(tag)} className="tag-chip">
                {tag}
                <span>{count}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
