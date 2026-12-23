import { Link } from 'react-router-dom'

export function NotFound() {
  return (
    <div className="page page--center">
      <h1 className="page__title">404</h1>
      <p className="page__desc">没有找到这篇文章或页面。</p>
      <Link to="/" className="button-link">
        回到首页
      </Link>
    </div>
  )
}
