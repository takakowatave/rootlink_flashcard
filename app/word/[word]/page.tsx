import { cache } from 'react'
import { notFound } from 'next/navigation'
import type { Metadata } from "next"
import WordPageClient from '@/components/WordPageClient'
import PhrasePageClient from '@/components/PhrasePageClient'
import { getPostsReferencingWord, getRootPostsForParts } from '@/lib/blog'
import { deckCardTitle, toShortName, sortDecksByDifficulty, getDeckImage } from '@/lib/deckDisplay'
import type { RewrittenPayload } from '@/types/Dictionary'
import { stripPhraseParens } from '@/lib/phraseDisplay'
import { phrasePath } from '@/lib/phrasePath'
import { phraseIllustrationSrc } from '@/lib/phraseIllustration'
import PHRASE_COMMONNESS from '@/lib/phraseCommonness.json'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// ISR: 1 ページあたり 24h キャッシュ。cookies/headers/searchParams を一切読まないことで
// ルート全体を static にし、ボットの巡回で Function Invocations が積まれないようにする。
// 2026-11-19 の Active CPU 枯渇インシデント対応。
// 新規解決した語は `/api/revalidate-word` 経由でそのパスだけ明示的に purge する。
export const revalidate = 86400
// generateStaticParams を空で返し dynamicParams を true にすると、全パスが「最初のアクセスで
// SSR → 以後キャッシュ」の ISR 動作になる。build output で ● マークで表示される。
export const dynamicParams = true
export async function generateStaticParams(): Promise<Array<{ word: string }>> {
  return []
}

/**
 * SSR は dictionary_cache だけを読む。Cloud Run も Oxford も呼ばない。
 *
 * この関数に Oxford へ到達する経路が存在しないことが、コスト保護の本体。
 * 未知の語を何万件踏まれても Supabase の空振りで終わる。
 * 認証判定やボット判定に依存しないので、条件が変わっても破れない。
 *
 * 新規語は、ユーザーが検索窓から引いた時点でクライアントの POST /resolve が
 * dictionary_cache に入れるため、その後はここで拾える。
 *
 * 埋め込み結合ではなく素の等価フィルタ2回にしているのは、
 * 挙動が確実で、失敗したときに全単語ページが 404 になる事故を避けるため。
 * どちらのクエリも Data Cache に載るので実コストはほぼゼロ。
 *
 * 2026-09 に AhrefsBot が /word/[存在しない語] を列挙し、SSR 経由で
 * Oxford の従量課金が積まれた。詳細は Notion「インシデント 2026-08 Oxford API」参照。
 */
const SUPABASE_HEADERS = {
  apikey: SUPABASE_ANON_KEY,
  Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
}

const DAY = 60 * 60 * 24

/**
 * 404 flash 対策:
 * 以前は searchParams.fresh=1 のときだけ no-store で引いて直前の /resolve 結果を
 * 確実に読んでいた。searchParams を読むとルートが dynamic になりキャッシュが効かない
 * ので、代わりにページ全体を ISR 化し、/resolve 成功直後に `/api/revalidate-word` で
 * 該当パスの Full Route Cache を明示的に invalidate する方式に切り替えた。
 * DB 空振り時 (dictionary_cache 未登録) の 404 も ISR でキャッシュされるが、
 * 新規解決すれば上記 revalidate が走って即座に新鮮な HTML に差し替わる。
 */
const resolveWord = cache(
  async (raw: string): Promise<{ resolved: string; dictionary: RewrittenPayload } | null> => {
    try {
      const wordRes = await fetch(
        `${SUPABASE_URL}/rest/v1/words?select=id,word&word=eq.${encodeURIComponent(raw)}&limit=1`,
        { headers: SUPABASE_HEADERS, next: { revalidate: DAY } }
      )
      if (!wordRes.ok) return null

      const wordRows: unknown = await wordRes.json()
      const wordRow = Array.isArray(wordRows) ? wordRows[0] : null
      const wordId = (wordRow as { id?: unknown } | null)?.id
      if (wordId === undefined || wordId === null) return null

      const resolved =
        typeof (wordRow as { word?: unknown }).word === "string"
          ? (wordRow as { word: string }).word
          : raw

      const cacheRes = await fetch(
        `${SUPABASE_URL}/rest/v1/dictionary_cache?select=payload&word_id=eq.${encodeURIComponent(
          String(wordId)
        )}&limit=1`,
        { headers: SUPABASE_HEADERS, next: { revalidate: DAY } }
      )
      if (!cacheRes.ok) return null

      const cacheRows: unknown = await cacheRes.json()
      const cacheRow = Array.isArray(cacheRows) ? cacheRows[0] : null
      const payload = (cacheRow as { payload?: unknown } | null)?.payload
      if (!payload) return null

      return { resolved, dictionary: payload as RewrittenPayload }
    } catch {
      return null
    }
  }
)

/**
 * words.word は基本小文字だが、略語など大文字で登録されている語 (BA, PhD, TCP/IP など) がある。
 * 小文字で見つからなければ、URL に来た元の表記でもう一度引く。どちらも Supabase を読むだけ。
 */
async function resolveWordAnyCase(
  original: string,
): Promise<{ resolved: string; dictionary: RewrittenPayload } | null> {
  const lower = original.toLowerCase()
  const hit = await resolveWord(lower)
  if (hit) return hit
  return original !== lower ? resolveWord(original) : null
}

const filterExistingWords = cache(async (candidates: string[]): Promise<string[]> => {
  const unique = [...new Set(candidates.map((c) => c.toLowerCase()).filter(Boolean))]
  if (unique.length === 0) return []
  try {
    const inList = unique.map((w) => `"${w.replace(/"/g, '')}"`).join(',')
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/words?select=word,dictionary_cache!inner(word_id)&word=in.(${encodeURIComponent(inList)})&limit=2000`,
      { headers: SUPABASE_HEADERS, next: { revalidate: DAY } }
    )
    if (!res.ok) return []
    const rows = (await res.json()) as Array<{ word: string }>
    const found = new Set(rows.map((r) => r.word.toLowerCase()))
    return candidates.filter((d) => found.has(d.toLowerCase()))
  } catch {
    return []
  }
})

/**
 * その単語が収録されている公式デッキ (is_official=true) を返す。
 * Notion issue 3d2d9703-…-7fcfc の「単語ページに試験レベルバッジとデッキ導線を追加」用。
 * SSR で 1 回叩けば済むよう PostgREST の embed で 1 リクエストにまとめる。
 * 該当なしなら空配列。全単語ページから公式デッキへの内部リンクが集まる。
 */
export type WordDeckCard = {
  slug: string
  // シリーズ系 (Cuppa English 等) は label を伏せるので optional
  label?: string
  shortName: string
  wordCount: number
  imageSrc?: string
  isPremium: boolean
}

// 内部シェイプ: sortDecksByDifficulty が name / label / is_premium を要求するので合わせる。
type SortableRow = {
  slug: string
  name: string
  label: string
  shortName: string
  wordCount: number
  imageSrc?: string
  is_premium: boolean
}

// 熟語ページ用。熟語の deck_words 行は word ではなく phrase_card_id で結ぶので別関数にする。
const getDecksContainingPhrase = cache(async (phraseCardId: string): Promise<WordDeckCard[]> =>
  fetchContainingDecks(`phrase_card_id=eq.${encodeURIComponent(phraseCardId)}`)
)

const getDecksContainingWord = cache(async (word: string): Promise<WordDeckCard[]> =>
  fetchContainingDecks(`word=eq.${encodeURIComponent(word)}`)
)

async function fetchContainingDecks(filter: string): Promise<WordDeckCard[]> {
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/deck_words?select=decks(id,slug,name,label,is_official,is_premium,word_count)&${filter}&limit=200`,
      { headers: SUPABASE_HEADERS, next: { revalidate: DAY } }
    )
    if (!res.ok) return []
    type Row = { decks: { id: string; slug: string | null; name: string; label: string; is_official: boolean; is_premium: boolean; word_count: number | null } | null }
    const rows = (await res.json()) as Row[]
    const seen = new Set<string>()
    const sortable: SortableRow[] = []
    for (const r of rows) {
      const d = r.decks
      if (!d || !d.is_official) continue
      const slug = d.slug ?? d.id
      if (seen.has(slug)) continue
      seen.add(slug)
      const shortName = toShortName(d.name, d.label)
      sortable.push({
        slug,
        name: d.name,
        label: d.label,
        shortName,
        wordCount: d.word_count ?? 0,
        imageSrc: getDeckImage(d.label, shortName),
        is_premium: !!d.is_premium,
      })
    }
    return sortDecksByDifficulty(sortable).map((r) => {
      // シリーズ系 (英会話 Cuppa English 等) はラベル+長い name で桁あふれするので
      // deckCardTitle で title のみ (「Cuppa English」) に短縮し、label も伏せる。
      const card = deckCardTitle(r.name, r.label)
      return {
        slug: r.slug,
        // シリーズ系は label を undefined にしておく (deckCardTitle の仕様に従う)
        label: card.label,
        shortName: card.title,
        wordCount: r.wordCount,
        imageSrc: r.imageSrc,
        isPremium: r.is_premium,
      }
    })
  } catch {
    return []
  }
}

/**
 * 語源ツリー (語根チップを開くと出る「語源仲間」) を SSR で先に引いておく。
 *
 * 以前はクライアントで etymology_part_words を読んでいたため HTML に出ず、
 * Googlebot が単語ページ同士を辿れなかった (SEO基盤整備 Epic「単語ページの孤立解消」)。
 * クエリ条件は EtymologyBlock のクライアント側と同じにしてある。
 *
 * linkable は dictionary_cache を持つ語だけ。キャッシュの無い語は /word/ が 404 になるので
 * リンクにしない (クローラーに 404 を大量に踏ませないため)。
 * Supabase を読むだけで Cloud Run / Oxford には一切到達しない。
 */
type EtymologyTreeWords = { relatedWords: Record<string, string[]>; linkable: string[] }

const getEtymologyTreeWords = cache(
  async (headword: string, dictionary: RewrittenPayload | null): Promise<EtymologyTreeWords> => {
    const empty: EtymologyTreeWords = { relatedWords: {}, linkable: [] }
    type Part = { text?: string | null; meaning?: string | null; meaningJa?: string | null }
    const structure = (dictionary as unknown as {
      etymologyData?: { structure?: { type?: string; parts?: Part[] } } | null
    } | null)?.etymologyData?.structure
    if (!structure || structure.type !== 'parts' || !Array.isArray(structure.parts)) return empty
    const parts = structure.parts.filter((p) => p && (p.text || p.meaning) && p.text)
    if (parts.length === 0) return empty
    const head = headword.toLowerCase()
    try {
      const relatedEntries = await Promise.all(
        parts.map(async (part) => {
          const partText = String(part.text).toLowerCase()
          const meaningJa = part.meaningJa?.trim() || null
          const meaningEn = part.meaning?.trim() || null
          let url =
            `${SUPABASE_URL}/rest/v1/etymology_part_words?select=word` +
            `&part_text=eq.${encodeURIComponent(partText)}` +
            `&word=neq.${encodeURIComponent(head)}&limit=24`
          if (meaningJa) url += `&meaning_ja=eq.${encodeURIComponent(meaningJa)}`
          else if (meaningEn) url += `&meaning_en=eq.${encodeURIComponent(meaningEn)}`
          const res = await fetch(url, { headers: SUPABASE_HEADERS, next: { revalidate: DAY } })
          if (!res.ok) return [partText, [] as string[]] as const
          const rows = (await res.json()) as Array<{ word: string }>
          return [partText, rows.map((r) => r.word).slice(0, 8)] as const
        })
      )
      const relatedWords: Record<string, string[]> = {}
      for (const [k, v] of relatedEntries) if (v.length > 0) relatedWords[k] = v
      const all = [...new Set(Object.values(relatedWords).flat().map((w) => w.toLowerCase()))]
      if (all.length === 0) return { relatedWords, linkable: [] }

      const inList = all.map((w) => `"${w.replace(/"/g, '')}"`).join(',')
      const wordsRes = await fetch(
        `${SUPABASE_URL}/rest/v1/words?select=id,word&word=in.(${encodeURIComponent(inList)})&limit=500`,
        { headers: SUPABASE_HEADERS, next: { revalidate: DAY } }
      )
      if (!wordsRes.ok) return { relatedWords, linkable: [] }
      const wordRows = (await wordsRes.json()) as Array<{ id: string | number; word: string }>
      if (wordRows.length === 0) return { relatedWords, linkable: [] }
      const idList = wordRows.map((r) => encodeURIComponent(String(r.id))).join(',')
      const cacheRes = await fetch(
        `${SUPABASE_URL}/rest/v1/dictionary_cache?select=word_id&word_id=in.(${idList})&limit=500`,
        { headers: SUPABASE_HEADERS, next: { revalidate: DAY } }
      )
      if (!cacheRes.ok) return { relatedWords, linkable: [] }
      const cached = new Set(((await cacheRes.json()) as Array<{ word_id: string | number }>).map((r) => String(r.word_id)))
      const linkable = wordRows.filter((r) => cached.has(String(r.id))).map((r) => r.word.toLowerCase())
      return { relatedWords, linkable }
    } catch {
      return empty
    }
  }
)

function readDerivativesFromDictionary(dictionary: RewrittenPayload | null): string[] {
  const raw = (dictionary as unknown as { derivatives?: unknown } | null)?.derivatives
  if (!Array.isArray(raw)) return []
  return raw.filter((v): v is string => typeof v === 'string' && v.length > 0)
}

// 完全一致 (ilike, case-insensitive) で引く。以前は末尾に `*` を付けていたため
// `/word/meet` のフォールバックが `meet up with someone` を prefix match で拾って
// 単語検索が熟語ページに化ける事故が起きていた (2026-09-20 kiko 指摘)。
// フレーズページの「構成単語」リンクは dictionary_cache を持つ語だけに絞る。
// それ以外は PhrasePageClient 側でプレーンテキスト表示にして 404 を踏ませない。
// 使い方は PhrasePageClient の STOP_WORDS / getComponentWords と同じ分解規則。
const PHRASE_STOP_WORDS = new Set(['a','an','the','to','of','in','on','at','by','for','with','as','is','be','or','and','not','so','but','one','all','out','up','off','had','got','get','do','from','sth','sb',"one's"])

const getLinkableComponentWords = cache(async (phrase: string): Promise<string[]> => {
  const stripped = phrase.replace(/\s*\([^)]*\)\s*$/, '').trim()
  const candidates = [...new Set(
    stripped.split(/\s+/)
      .filter(w => /^[a-zA-Z]+$/.test(w) && !PHRASE_STOP_WORDS.has(w.toLowerCase()))
      .map(w => w.toLowerCase())
  )]
  if (candidates.length === 0) return []
  try {
    const inList = candidates.map(w => `"${w.replace(/"/g, '')}"`).join(',')
    const wordsRes = await fetch(
      `${SUPABASE_URL}/rest/v1/words?select=id,word&word=in.(${encodeURIComponent(inList)})&limit=50`,
      { headers: SUPABASE_HEADERS, next: { revalidate: DAY } }
    )
    if (!wordsRes.ok) return []
    const wordRows = (await wordsRes.json()) as Array<{ id: string | number; word: string }>
    if (wordRows.length === 0) return []
    const idList = wordRows.map(r => encodeURIComponent(String(r.id))).join(',')
    const cacheRes = await fetch(
      `${SUPABASE_URL}/rest/v1/dictionary_cache?select=word_id&word_id=in.(${idList})&limit=50`,
      { headers: SUPABASE_HEADERS, next: { revalidate: DAY } }
    )
    if (!cacheRes.ok) return []
    const cached = new Set(((await cacheRes.json()) as Array<{ word_id: string | number }>).map(r => String(r.word_id)))
    return wordRows.filter(r => cached.has(String(r.id))).map(r => r.word.toLowerCase())
  } catch {
    return []
  }
})

/**
 * 似た意味の表現: 手で選んだ related_phrases だけを出す（場面などでの自動選出はしない。
 * 意味が無関係な表現が並ぶと「似た意味」と誤読されるため）。
 * あわせて「似た表現との違い」(similar_ja) の表現のうちページがあるものへのリンクを返す。
 * similar_ja に載っている表現は「似た意味の表現」には重ねて出さない。
 */
const getRelatedPhrases = cache(async (card: { phrase: string; related_phrases?: string[] | null; similar_ja?: Array<{ phrase?: string | null }> | null }): Promise<{ title: string; items: Array<{ phrase: string; href: string }>; similarHrefs: Record<string, string> } | null> => {
  try {
    const norm = (x: string) => x.trim().toLowerCase()
    const similarNames = (card.similar_ja ?? []).map((x) => x?.phrase ?? '').filter((x) => x && !x.includes('/'))
    const similarSet = new Set(similarNames.map(norm))
    const picked = (card.related_phrases ?? [])
      .filter((x) => x && !x.includes('/') && !similarSet.has(norm(x)) && norm(x) !== norm(card.phrase))
    const candidates = [...new Set([...picked, ...similarNames.map(norm)])]
    if (candidates.length === 0) return null
    const inList = candidates.map((x) => `"${x.replace(/"/g, '')}"`).join(',')
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/phrase_cards?select=phrase&phrase=in.(${encodeURIComponent(inList)})&skip_reason=is.null&meaning_ja=not.is.null&limit=40`,
      { headers: SUPABASE_HEADERS, next: { revalidate: DAY } }
    )
    if (!res.ok) return null
    const found = new Set(((await res.json()) as Array<{ phrase: string }>).map((r) => r.phrase))
    // 並びは選んだ順のまま
    const items = picked
      .filter((x) => found.has(x))
      .map((x) => ({ phrase: stripPhraseParens(x), href: phrasePath(x) }))
    const similarHrefs: Record<string, string> = {}
    for (const name of similarNames) {
      if (found.has(norm(name))) similarHrefs[name] = phrasePath(norm(name))
    }
    return { title: '似た意味の表現', items, similarHrefs }
  } catch {
    return null
  }
})

// 単語ページの「〇〇を使った表現」。その単語を語として含む公開中の熟語を最大12件、よく使う順に出す。
// ありふれた語・機能語（the / get / about など）の単語ページには出さない。
const PHRASE_LINK_STOP = new Set([
  'a', 'an', 'the', "one's", 'someone', 'something', "someone's", 'sb', 'sth', 'to', 'of', 'in', 'on', 'for', 'and', 'be', 'it',
  'oneself', 'with', 'at', 'up', 'out', 'off', 'is', 'you', 'i', 'do', 'get', 'have', 'make', 'go', 'take',
  'about', 'all', 'as', 'by', 'doing', 'from', 'if', 'into', 'no', 'not', 'over', 'that', 'through',
])
const PHRASE_SLOT = new Set(['someone', 'something', "one's", "someone's", 'oneself', 'sb', 'sth'])
// 小さいほど先。よく使う度（app/lib/phraseCommonness.json、1〜5、無ければ3）を最優先にし、
// 同点なら 古い言い方は後ろ → 英米共通が先 → その単語で始まる熟語が先 → slot を除いた語数が少ないほど先。
function phraseOrder(r: { phrase: string; era: string | null; locale: string | null }, head: string): number {
  const score = (PHRASE_COMMONNESS as Record<string, number>)[r.phrase] ?? 3
  const old = r.era === 'dated' || r.era === 'old_fashioned' ? 100 : 0
  const regional = r.locale ? 10 : 0
  const notFirst = r.phrase.toLowerCase().startsWith(`${head} `) ? 0 : 5
  const words = r.phrase.toLowerCase().split(/\s+/).filter((t) => !PHRASE_SLOT.has(t)).length
  return (5 - score) * 1000 + old + regional + notFirst + words
}
const getPhrasesUsingWord = cache(async (word: string): Promise<Array<{ phrase: string; href: string }>> => {
  const w = word.toLowerCase().trim()
  if (!w || w.length > 40 || PHRASE_LINK_STOP.has(w) || !/^[a-z'-]+$/.test(w)) return []
  try {
    const or = `(phrase.ilike.${w} *,phrase.ilike.* ${w},phrase.ilike.* ${w} *)`
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/phrase_cards?select=phrase,era,locale&or=${encodeURIComponent(or)}&skip_reason=is.null&meaning_ja=not.is.null&limit=200`,
      { headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }, next: { revalidate: 86400 } },
    )
    if (!res.ok) return []
    const rows = (await res.json()) as Array<{ phrase: string; era: string | null; locale: string | null }>
    return rows
      .filter((r) => r.phrase && !r.phrase.includes('/') && r.phrase.toLowerCase().split(/\s+/).includes(w))
      .sort((a, b) => phraseOrder(a, w) - phraseOrder(b, w) || a.phrase.localeCompare(b.phrase))
      .slice(0, 12)
      .map((r) => ({ phrase: stripPhraseParens(r.phrase), href: phrasePath(r.phrase) }))
  } catch {
    return []
  }
})

const resolvePhrase = cache(async (raw: string) => {
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/phrase_cards?phrase=ilike.${encodeURIComponent(raw)}&meaning_ja=not.is.null&skip_reason=is.null&limit=1`,
      { headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }, next: { revalidate: 60 * 60 } }
    )
    if (!res.ok) return null
    const data = await res.json()
    return data?.[0] ?? null
  } catch {
    return null
  }
})

type MetaDictionary = {
  senseGroups?: Array<{
    senses?: Array<{ senseId?: string }>
  }>
  locales?: {
    ja?: {
      senses?: Record<string, { meaning?: string }>
    }
  }
}

function getFirstJaMeaning(dictionary: MetaDictionary | null): string | null {
  const jaSenses = dictionary?.locales?.ja?.senses
  if (!jaSenses) return null
  const firstSenseId = dictionary?.senseGroups?.[0]?.senses?.[0]?.senseId
  if (!firstSenseId) return null
  const meaning = jaSenses[firstSenseId]?.meaning?.trim()
  return meaning || null
}

type MetaDictionaryWithEn = MetaDictionary & {
  senseGroups?: Array<{ senses?: Array<{ senseId?: string; definition?: string }> }>
}

function buildTitle(word: string): string {
  // layout.tsx の metadata.template が "%s | RootLink" を付けるので、ここでは語単体にする。
  // ISR 化に伴い locale を server で判定しない (cookies/headers 読取はルートを dynamic にする)。
  // JA 読者が圧倒的多数なので static HTML の title は JA 固定。EN 読者向けの表示は
  // クライアント側 (`detectDisplayLocale`) で swap する。
  return `${word} の語源と意味｜語根から覚える英単語`
}

function buildDescription(word: string, dictionary: MetaDictionaryWithEn | null): string {
  const jaMeaning = getFirstJaMeaning(dictionary)
  if (jaMeaning) {
    return `${word} の意味は「${jaMeaning}」。語根と語源から英単語の成り立ちを解説します。`
  }
  return `${word} の語源と意味を語根から解説します。RootLink で英単語を語源から理解しよう。`
}

type PhraseMetaRow = {
  phrase: string
  locale: string | null
  meaning_ja: string | null
  us_equivalent: string | null
  senses: Array<{ meaning_ja?: string | null }> | null
}

// 熟語ページの title / description。検索は「表現 意味」「表現 使い方」が中心なので両方入れる。
// イギリス英語の表現は「アメリカでの言い方」を売りにする。(2026-12-15 決定)
function buildPhraseMetadata(card: PhraseMetaRow): Metadata {
  const phrase = stripPhraseParens(card.phrase)
  const isBritish = card.locale === 'en-GB'
  const us = isBritish ? card.us_equivalent?.trim() || null : null
  const meaning = (card.senses?.[0]?.meaning_ja ?? card.meaning_ja ?? '').trim()
  const title = us
    ? `${phrase} の意味と使い方｜イギリス英語・アメリカでの言い方`
    : `${phrase} の意味と使い方｜例文・ニュアンス`
  const kind = isBritish ? 'イギリス英語の表現' : '英語表現'
  const description = [
    meaning ? `${phrase} は「${meaning}」という意味の${kind}。` : `${phrase} の意味と使い方。`,
    us ? `アメリカでは ${us} と言います。` : '',
    '例文と和訳、ニュアンスや使う場面まで解説します。',
  ].join('')
  const path = phrasePath(card.phrase)
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: `${title} | RootLink`,
      description,
      url: `https://www.rootlink.app${path}`,
      locale: 'ja_JP',
    },
    twitter: { card: 'summary', title: `${title} | RootLink`, description },
  }
}

export async function generateMetadata({
  params,
}: {
  params: { word: string }
}): Promise<Metadata> {
  const original = decodeURIComponent(params.word).replace(/_/g, ' ').trim()
  const raw = original.toLowerCase()

  // 熟語ページ。本文 (Page) と同じ順で解決する: 複数語は熟語を先に、単語が無ければ熟語
  const phraseFirst = raw.includes(' ') ? await resolvePhrase(raw) : null
  const data = phraseFirst ? null : await resolveWordAnyCase(original)
  const phraseCard = phraseFirst ?? (data ? null : await resolvePhrase(raw))
  if (phraseCard) return buildPhraseMetadata(phraseCard as PhraseMetaRow)

  const word = data?.resolved ?? raw
  const dictionary = (data?.dictionary ?? null) as MetaDictionaryWithEn | null
  const title = buildTitle(word)
  const description = buildDescription(word, dictionary)
  const cardUrl = `https://www.rootlink.app/word/${encodeURIComponent(word)}/card.png`
  return {
    title,
    description,
    alternates: {
      canonical: `/word/${encodeURIComponent(word)}`,
    },
    openGraph: {
      title: `${word} | RootLink`,
      description,
      url: `https://www.rootlink.app/word/${encodeURIComponent(word)}`,
      locale: 'ja_JP',
      images: [{ url: cardUrl, width: 1200, height: 675, alt: `${word} — RootLink` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${word} | RootLink`,
      description,
      images: [cardUrl],
    },
  }
}

export default async function Page({
  params,
}: {
  params: { word: string }
}) {
  const original = decodeURIComponent(params.word).replace(/_/g, ' ').trim()
  const raw = original.toLowerCase()

  // 複数語はフレーズを優先して検索（語源ツリーを避ける）
  if (raw.includes(' ')) {
    const phraseCard = await resolvePhrase(raw)
    if (phraseCard) {
      const [containingDecks, linkableComponentWords, relatedPhrases] = await Promise.all([
        getDecksContainingPhrase(phraseCard.id),
        getLinkableComponentWords(phraseCard.phrase as string),
        getRelatedPhrases(phraseCard),
      ])
      return <PhrasePageClient card={phraseCard} illustrationSrc={phraseIllustrationSrc(phraseCard.id)} containingDecks={containingDecks} linkableComponentWords={linkableComponentWords} relatedPhrases={relatedPhrases ?? undefined} />
    }
  }

  const data = await resolveWordAnyCase(original)
  if (data) {
    const resolvedWord = data.resolved
    const rawDerivatives = readDerivativesFromDictionary(data.dictionary)
    const etymologyStructure = data.dictionary.etymologyData?.structure
    const etymologyPartTexts =
      etymologyStructure && etymologyStructure.type === 'parts' ? etymologyStructure.parts.map((p) => p.text) : []
    const [referencingPosts, initialExistingDerivatives, containingDecks, etymologyTree, rootPosts, phrasesUsingWord] = await Promise.all([
      getPostsReferencingWord(resolvedWord),
      filterExistingWords(rawDerivatives),
      getDecksContainingWord(resolvedWord),
      getEtymologyTreeWords(resolvedWord, data.dictionary),
      getRootPostsForParts(etymologyPartTexts),
      getPhrasesUsingWord(resolvedWord),
    ])
    // 語根まとめ記事はカードで別に出すので、テキストリンクの記事一覧からは外す
    const rootPostSlugs = new Set(rootPosts.map((p) => p.slug))
    const relatedPosts = referencingPosts.filter((p) => !rootPostSlugs.has(p.slug))
    // initialPinnedSenseId / initialDisplayLocale は ISR 化のため server から渡さない。
    // pin は WordPageClient が `useSearchParams()` で、locale は `detectDisplayLocale()` で
    // クライアント側で確定させる。
    return (
      <WordPageClient
        key={resolvedWord}
        word={resolvedWord}
        dictionary={data.dictionary}
        relatedPosts={relatedPosts}
        rootPosts={rootPosts}
        initialExistingDerivatives={initialExistingDerivatives}
        containingDecks={containingDecks}
        initialEtymologyRelatedWords={etymologyTree.relatedWords}
        etymologyLinkableWords={etymologyTree.linkable}
        phrasesUsingWord={phrasesUsingWord}
      />
    )
  }

  // 単語がなければ phrase_cards を検索
  const phraseCard = await resolvePhrase(raw)
  if (phraseCard) {
    const [containingDecks, linkableComponentWords, relatedPhrases] = await Promise.all([
      getDecksContainingPhrase(phraseCard.id),
      getLinkableComponentWords(phraseCard.phrase as string),
      getRelatedPhrases(phraseCard),
    ])
    return <PhrasePageClient card={phraseCard} illustrationSrc={phraseIllustrationSrc(phraseCard.id)} containingDecks={containingDecks} linkableComponentWords={linkableComponentWords} relatedPhrases={relatedPhrases ?? undefined} />
  }

  // キャッシュに無い語は 404。ここで Oxford を叩きに行かない。
  // 200 を返すとクローラーが正常ページとして index し、再訪し続ける。
  notFound()
}
