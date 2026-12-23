import { useParams } from 'react-router-dom'
import { getPostsByTag } from '../lib/posts'
import { PostList } from '../components/PostList'

export function Tag() {
  const params = useParams<{ tag: string }>()
  let tag = params.tag ?? ''
  try {
    tag = decodeURIComponent(tag)
  } catch {
    // 保留原始标签
  }
  const posts = getPostsByTag(tag)

  return (
    <div className="page">
      <header className="page__head">
        <p className="page__eyebrow">标签</p>
        <h1 className="page__title">#{tag}</h1>
        <p className="page__desc">共 {posts.length} 篇文章。</p>
      </header>
      {posts.length === 0 ? <p className="empty">这个标签下还没有文章。</p> : <PostList posts={posts} />}
    </div>
  )
}
