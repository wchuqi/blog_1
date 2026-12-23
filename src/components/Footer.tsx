import { siteConfig } from '../config'

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer__inner">
        <div>
          <strong>{siteConfig.title}</strong>
          <p>{siteConfig.description}</p>
        </div>
        <div className="footer__links">
          <a href={siteConfig.repo} target="_blank" rel="noreferrer">
            GitHub 仓库
          </a>
          <span>用 Markdown 书写 · 由 GitHub Pages 发布</span>
        </div>
      </div>
    </footer>
  )
}
