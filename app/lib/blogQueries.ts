import { supabase } from '@/lib/supabaseClient'
import { phraseIllustrationSrc } from '@/lib/phraseIllustration'
import { extractPhraseCardIds, extractWordCardWords, type Post } from '@/lib/blog'
import type { EmbeddedPhrase } from '@/components/PhraseCardEmbed'
import type { SavedWordDictionary } from '@/types/Dictionary'

export type PostLink = { slug: string; title: string }
export type PostCard = {
  slug: string
  title: string
  tags: string[] | null
  published_at: string | null
  hero_image_url?: string | null
  thumb_image_url?: string | null
  author_key?: string | null
}

// ─────────────────────────────────────────────────────────────
// 公開判定の中央フィルタ (予約投稿対応)
//
// 「公開済み」= published_at が null でない かつ 現在時刻 (UTC ISO) 以前。
// これで下書き (null) と未来日付 (予約投稿) の両方を弾く。
// ブログ一覧 / [slug] / タグ / sitemap / cover.png など全経路がここを通す。
// 個別に .lte を書き散らさないこと (kiko 指示)。
// ─────────────────────────────────────────────────────────────

export function publishedNowIso(): string {
  return new Date().toISOString()
}

// supabase-js の query builder chain に .not(...).lte(...) を差し込む。
// generic Q は select() が返す PostgrestFilterBuilder<...> だが、型引数の細部を
// 縛ると .contains / .overlaps などのチェーンで型汚染するので、ここでは any 経由に。
export function applyPublishedFilter<Q>(q: Q): Q {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const anyQ = q as any
  return anyQ
    .not('published_at', 'is', null)
    .lte('published_at', publishedNowIso()) as Q
}

// REST 直叩き経路 (fetch(`${SUPABASE_URL}/rest/v1/posts?...`)) に付ける URL クエリ文字列。
// & プレフィックスは付けないので、呼び出し側で `&` か `?` の後に連結する。
// 時刻は 5 分単位に切り捨てる。ミリ秒のままだと URL が毎回変わって Data Cache に一度も当たらず、
// 単語ページを作るたびに全記事の本文を取り直すことになる。
const PUBLISHED_URL_STEP_MS = 5 * 60 * 1000
export function publishedFilterUrl(): string {
  const now = new Date(Math.floor(Date.now() / PUBLISHED_URL_STEP_MS) * PUBLISHED_URL_STEP_MS).toISOString()
  return `published_at=not.is.null&published_at=lte.${encodeURIComponent(now)}`
}

// 本文に埋め込まれた phrase-card / word-card をまとめて取得する。
// 記事ページとプレビューページで同じ処理を使う。
export async function fetchPostEmbeds(content: string): Promise<{
  phraseMap: Record<string, EmbeddedPhrase>
  wordCardMap: Record<string, SavedWordDictionary | null>
}> {
  const phraseIds = extractPhraseCardIds(content)
  const wordCardWords = extractWordCardWords(content)

  const [phraseRes, wordRes] = await Promise.all([
    phraseIds.length > 0
      ? supabase
          .from('phrase_cards')
          .select('id, phrase, meaning_ja, meaning_en, explanation_ja, explanation_en, example_en, example_ja, type, register, locale, senses, us_equivalent')
          .in('id', phraseIds)
          .limit(phraseIds.length)
      : Promise.resolve({ data: null }),
    wordCardWords.length > 0
      ? supabase
          .from('words')
          .select('word, dictionary_cache!inner(payload)')
          .in('word', wordCardWords)
          .limit(wordCardWords.length)
      : Promise.resolve({ data: null }),
  ])

  const phraseMap = phraseRes.data
    ? Object.fromEntries((phraseRes.data as EmbeddedPhrase[]).map((p) => [p.id, { ...p, illustrationSrc: phraseIllustrationSrc(p.id) }]))
    : {}

  const wordCardMap = wordRes.data
    ? Object.fromEntries(
        (wordRes.data as Array<{
          word: string
          dictionary_cache: { payload: SavedWordDictionary | null } | { payload: SavedWordDictionary | null }[] | null
        }>).map((row) => {
          const cache = Array.isArray(row.dictionary_cache) ? row.dictionary_cache[0] : row.dictionary_cache
          return [row.word, (cache?.payload ?? null) as SavedWordDictionary | null]
        })
      )
    : {}

  return { phraseMap, wordCardMap }
}

// 公開日を基準にした前後の記事。下書きのプレビューでも日付を渡せば前後が出る。
// 公開判定は applyPublishedFilter に集約 (下書き / 予約投稿を除外)。
export async function fetchAdjacentPosts(date: string): Promise<{ prev: PostLink | null; next: PostLink | null }> {
  const [{ data: prev }, { data: next }] = await Promise.all([
    applyPublishedFilter(
      supabase.from('posts').select('slug, title')
    )
      .lt('published_at', date)
      .order('published_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    applyPublishedFilter(
      supabase.from('posts').select('slug, title')
    )
      .gt('published_at', date)
      .order('published_at', { ascending: true })
      .limit(1)
      .maybeSingle(),
  ])
  return { prev: (prev as PostLink | null) ?? null, next: (next as PostLink | null) ?? null }
}

export type TagCount = { tag: string; count: number }

// 公開記事のタグを数えて多い順に返す。サイドカラムのカテゴリー欄で使う。
export async function fetchTagCounts(): Promise<TagCount[]> {
  const { data } = await applyPublishedFilter(
    supabase.from('posts').select('tags')
  ).limit(5000)

  const counts = new Map<string, number>()
  ;((data as { tags: string[] | null }[] | null) ?? []).forEach((row) => {
    ;(row.tags ?? []).forEach((tag) => counts.set(tag, (counts.get(tag) ?? 0) + 1))
  })

  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'ja'))
}

// 最新の公開記事を1件。ダッシュボードのブログ動線バナーで使う。
export async function fetchLatestPost(): Promise<PostCard | null> {
  const { data } = await applyPublishedFilter(
    supabase.from('posts').select('slug, title, tags, published_at, hero_image_url, thumb_image_url, author_key')
  )
    .order('published_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  return (data as PostCard | null) ?? null
}

// タグで絞った公開記事の一覧。
export async function fetchPostsByTag(tag: string): Promise<PostCard[]> {
  const { data } = await applyPublishedFilter(
    supabase.from('posts').select('slug, title, tags, published_at, hero_image_url, thumb_image_url, author_key')
  )
    .contains('tags', [tag])
    .order('published_at', { ascending: false })
    .limit(200)
  return (data as PostCard[] | null) ?? []
}

// 著者（シリーズ）ごとの公開記事を新しい順に。/cuppa など著者ページで使う。
export async function fetchPostsByAuthor(authorKey: string): Promise<PostCard[]> {
  const { data } = await applyPublishedFilter(
    supabase.from('posts').select('slug, title, tags, published_at, hero_image_url, thumb_image_url, author_key')
  )
    .eq('author_key', authorKey)
    .order('published_at', { ascending: false })
    .limit(200)
  return (data as PostCard[] | null) ?? []
}

// サイドカラム用の関連記事。同じタグを持つ公開記事を新しい順に。
export async function fetchRelatedPosts(current: Pick<Post, 'slug' | 'tags'>): Promise<{
  related: PostCard[]
}> {
  const tags = current.tags ?? []
  if (tags.length === 0) return { related: [] }

  const { data } = await applyPublishedFilter(
    supabase.from('posts').select('slug, title, tags, published_at')
  )
    .neq('slug', current.slug)
    .overlaps('tags', tags)
    .order('published_at', { ascending: false })
    .limit(3)

  return { related: (data as PostCard[] | null) ?? [] }
}
