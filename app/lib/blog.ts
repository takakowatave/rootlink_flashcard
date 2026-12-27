import { cache } from 'react'
import { publishedFilterUrl } from '@/lib/blogQueries'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export type Post = {
  id: string
  title: string
  slug: string
  content: string
  tags: string[] | null
  published_at: string | null
  created_at: string
  hero_image_url: string | null
  // 一覧・カルーセルのサムネイル専用。記事上部と OGP には使わない
  thumb_image_url: string | null
  meta_description: string | null
  // 記事ごとの著者キー (app/lib/blogAuthor.ts の BLOG_AUTHORS を引く)。null なら Yui。
  author_key: string | null
  // 記事末尾で誘導するデッキ slug。指定があれば「デッキを見る」CTA、null なら従来の登録誘導。
  cta_deck_slug: string | null
}

export type Heading = { id: string; level: number; text: string }

// 記事本文の Markdown から h1〜h3 を抽出して、目次リンク用の id を付与する
export function extractHeadings(markdown: string): Heading[] {
  const headingRegex = /^(#{1,3})\s+(.+)$/gm
  const headings: Heading[] = []
  let match: RegExpExecArray | null
  while ((match = headingRegex.exec(markdown)) !== null) {
    const text = match[2].trim()
    const id = text
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^\w\-ぁ-んァ-ヶ一-龠]/g, '')
    headings.push({ level: match[1].length, text, id })
  }
  return headings
}

// 本文中の `<phrase-card id="uuid" />` と `<phrase-illustration id="uuid" />` から phrase_card ID を全部抜き出す
export function extractPhraseCardIds(markdown: string): string[] {
  const re = /<phrase-(?:card|illustration)\s+id=["']([^"']+)["']\s*\/?>/gi
  const ids = new Set<string>()
  let m: RegExpExecArray | null
  while ((m = re.exec(markdown)) !== null) {
    ids.add(m[1])
  }
  return Array.from(ids)
}

export type WordCardEntry = { word: string; senseIndex?: number }

// 本文中の `<word-card word="historic" sense="2" />` を抜き出す。
// sense 属性は 1-based の序数。省略時は先頭 sense にフォールバック。
export function extractWordCardEntries(markdown: string): WordCardEntry[] {
  const re = /<word-card\s+([^/>]+?)\s*\/?>/gi
  const out: WordCardEntry[] = []
  const seen = new Set<string>()
  let m: RegExpExecArray | null
  while ((m = re.exec(markdown)) !== null) {
    const attrs = m[1]
    const wordMatch = /word=["']([^"']+)["']/i.exec(attrs)
    if (!wordMatch) continue
    const word = wordMatch[1].trim().toLowerCase()
    if (!word) continue
    const senseMatch = /sense=["']([^"']+)["']/i.exec(attrs)
    const senseIndex = senseMatch ? Number.parseInt(senseMatch[1], 10) : undefined
    const senseFinal = senseIndex && Number.isFinite(senseIndex) && senseIndex >= 1 ? senseIndex : undefined
    const key = `${word}::${senseFinal ?? ''}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push({ word, senseIndex: senseFinal })
  }
  return out
}

// unique な word だけを取り出す（DB fetch 用）
export function extractWordCardWords(markdown: string): string[] {
  return Array.from(new Set(extractWordCardEntries(markdown).map((e) => e.word)))
}

export type RelatedPost = Pick<Post, 'title' | 'slug'>

// 公開済み記事の本文をまとめて取得。同一リクエスト内で dedupe される。
// supabase-js 内部 fetch は Next.js 14 の force-cache 既定で Data Cache に固定されるため、
// REST を直叩きして revalidate を明示する（発行から最大5分で反映）。
// 公開判定 (published_at not null かつ現在時刻以前) は blogQueries.publishedFilterUrl に集約。
const fetchPublishedPostsWithContent = cache(async (): Promise<Array<Pick<Post, 'title' | 'slug' | 'content'>>> => {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/posts?select=title,slug,content&${publishedFilterUrl()}&order=published_at.desc`,
    {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
      next: { revalidate: 300 },
    }
  )
  if (!res.ok) return []
  return (await res.json()) as Array<Pick<Post, 'title' | 'slug' | 'content'>>
})

// 語根まとめ記事。slug は語根そのもの（例: /blog/voc）で、タイトルは「{語根}」は「{意味}」…。
// slug とタイトル先頭の語根が一致するものだけを語根記事とみなす。
export function rootOfPost(p: { slug: string; title: string }): string | null {
  const m = p.title.match(/^「([^」]+)」は「/)
  if (!m) return null
  const root = m[1].trim().toLowerCase()
  return p.slug.toLowerCase() === root ? root : null
}

export type RootPost = RelatedPost & { root: string; wordCount: number }

// 単語の語源パーツ（例: ['e', 'voc']）に一致する語根まとめ記事を返す。公開記事のみ。
export async function getRootPostsForParts(parts: string[]): Promise<RootPost[]> {
  const roots = new Set(parts.map((p) => p.trim().toLowerCase()).filter(Boolean))
  if (roots.size === 0) return []
  const posts = await fetchPublishedPostsWithContent()
  const out: RootPost[] = []
  for (const p of posts) {
    const root = rootOfPost(p)
    if (!root || !roots.has(root)) continue
    out.push({ title: p.title, slug: p.slug, root, wordCount: extractWordCardWords(p.content ?? '').length })
  }
  return out
}

// 単語ページ用の逆引き。<word-card word="X" /> で当該単語を扱う公開記事を返す。
export async function getPostsReferencingWord(word: string): Promise<RelatedPost[]> {
  const target = word.trim().toLowerCase()
  if (!target) return []
  const posts = await fetchPublishedPostsWithContent()
  return posts
    .filter((p) => extractWordCardWords(p.content ?? '').includes(target))
    .map(({ title, slug }) => ({ title, slug }))
}
