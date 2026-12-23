export interface Post {
  slug: string
  title: string
  date: string
  description: string
  tags: string[]
  pinned: boolean
  draft: boolean
  words: number
  readingMinutes: number
}

export interface SearchDoc {
  slug: string
  text: string
}
