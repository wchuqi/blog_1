/// <reference types="vite/client" />

declare module 'virtual:posts-index' {
  const data: import('./lib/types').Post[]
  export default data
}

declare module 'virtual:posts-search-index' {
  const data: { slug: string; text: string }[]
  export default data
}
