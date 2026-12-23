import { allPosts } from '../lib/posts'
import { PostList } from '../components/PostList'

export function Articles() {
  return (
    <div className="page">
      <header className="page__head">
        <h1 className="page__title">全部文章</h1>
        <p className="page__desc">共 {allPosts.length} 篇，按置顶与日期排序。</p>
      </header>
      <PostList posts={allPosts} />
    </div>
  )
}
