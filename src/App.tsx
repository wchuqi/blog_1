import { Routes, Route } from 'react-router-dom'
import { Layout } from './components/Layout'
import { Home } from './pages/Home'
import { Articles } from './pages/Articles'
import { Archives } from './pages/Archives'
import { Tags } from './pages/Tags'
import { Tag } from './pages/Tag'
import { Search } from './pages/Search'
import { PostDetail } from './pages/PostDetail'
import { NotFound } from './pages/NotFound'

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="articles" element={<Articles />} />
        <Route path="archives" element={<Archives />} />
        <Route path="tags" element={<Tags />} />
        <Route path="tags/:tag" element={<Tag />} />
        <Route path="search" element={<Search />} />
        <Route path="posts/*" element={<PostDetail />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
