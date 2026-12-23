# blog_1

一个「KN 工作空间 + GitHub Pages 静态博客」二合一仓库。

- 在 KN 中打开这个工作空间，任意目录下的 `.md` 笔记就是博客文章，可以像知识库一样双链、打标签、编辑。
- 用 KN 的「版本管理」把工作空间提交并推送到 `https://github.com/wchuqi/blog_1`。
- GitHub Actions 收到 `main` 分支的推送后自动执行 `npm run build`，把生成的 `dist/` 发布到 GitHub Pages。

## 写文章

在仓库根目录或任意子目录新建 `.md` 文件即可，例如 `技能/精准式表达法/精准表达.md`。

不需要 frontmatter 也能发布：标题取文件名（或第一个 `#` 标题），日期取该文件最后一次 Git 提交时间，
摘要取正文第一段，标签取所在目录名。想手动控制时在文件开头写：

```yaml
---
title: 文章标题
date: 2026-12-23
description: 一句话摘要
tags: [技能, 表达]
pinned: false
draft: false
---

正文……
```

- `draft: true` 只在本地开发时可见，生产构建会隐藏。
- `pinned: true` 会排在首页最前并展示置顶卡片。
- 正文支持 GFM（表格、任务列表、代码高亮）、`[[双链]]`（按文件名自动链接到站内文章）和相对 `.md` 链接。
- 以下内容不会当作文章：`README.md`、`.kn/`、`node_modules/`、`dist/`、`src/`、`scripts/`、`.github/` 等。

## 本地预览

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # 生成 dist/，同时生成 404.html 供 GitHub Pages 子路径回退
```

线上地址：<https://wchuqi.github.io/blog_1/>

## 部署配置

仓库 Settings → Pages → Build and deployment → Source 选择 **GitHub Actions**。
工作流 `.github/workflows/deploy.yml` 会在推送到 `main` 时设置 `BASE_PATH="/blog_1/"` 并构建部署。

修改站点标题、简介、导航请编辑 `src/config.ts`。
