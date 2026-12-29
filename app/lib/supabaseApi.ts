import { getCurrentUser } from '@/lib/currentUser'
import { fetchPremiumDeckWords, type Plan } from '@/lib/premiumDeckWords'
import { supabase } from "./supabaseClient";
import type { WordInfo } from "@/types/WordInfo";
import type { SavedWordDictionary } from "@/types/Dictionary";
import type { SpeakingInfo } from "@/types/Speaking";
import { SPEAKING_KEY_PATTERN } from "./speaking";
import { applyDeckOverridesToDictionary } from "./dictionaryRender";

/* =========================================
 ① 保存トグル（DBは保存状態のみ）
========================================= */
export const FREE_PLAN_LIMIT = 100

export const toggleSaveStatus = async (
  word: WordInfo
): Promise<{ success: boolean; limitReached?: boolean }> => {
  const user = await getCurrentUser();
  if (!user) return { success: false };

  // words の書き込みは /resolve (Cloud Run, service_role) が担当。
  // ここでは既存 word_id を引くだけ。無ければ保存不可としてUI側で再検索を促す。
  const { data: existingWord, error: wordFetchError } = await supabase
    .from("words")
    .select("id")
    .eq("word", word.word)
    .maybeSingle();

  if (wordFetchError || !existingWord) {
    console.error("words 取得エラー:", wordFetchError);
    return { success: false };
  }

  const wordId: string = existingWord.id;

  // ③ 保存済み確認
  const { data: existingSaved, error: savedCheckError } = await supabase
    .from("saved_words")
    .select("id")
    .eq("user_id", user.id)
    .eq("word_id", wordId)
    .maybeSingle();

  if (savedCheckError) {
    console.error("saved_words check error:", savedCheckError);
    return { success: false };
  }

  // ④ 保存済みなら削除
  if (existingSaved) {
    const { error: deleteError } = await supabase
      .from("saved_words")
      .delete()
      .eq("id", existingSaved.id);

    if (deleteError) {
      console.error("削除エラー:", deleteError);
      return { success: false };
    }

    return { success: true };
  }

  // ⑤ 未保存なら保存（制限チェック — Premiumユーザーはスキップ）
  const plan = await getUserPlan()
  if (plan === "free") {
    const { count, error: countError } = await supabase
      .from("saved_words")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)

    if (countError) {
      console.error("saved_words count error:", countError)
      return { success: false }
    }

    if ((count ?? 0) >= FREE_PLAN_LIMIT) {
      return { success: false, limitReached: true }
    }
  }

  const { error: saveError } = await supabase.from("saved_words").insert({
    user_id: user.id,
    word_id: wordId,
  });

  if (saveError) {
    console.error("保存エラー:", saveError);
    return { success: false };
  }

  return { success: true };
};

/* =========================================
 ② ピン留め更新
========================================= */
export const updatePinnedSense = async (
  savedId: string,
  senseId: string
): Promise<void> => {
  const { error } = await supabase
    .from("saved_words")
    .update({ pinned_sense_id: senseId })
    .eq("id", savedId)

  if (error) {
    console.error("updatePinnedSense error:", error)
  }
}

/* =========================================
 ③ クイズ結果を記録
========================================= */
export const saveQuizResult = async (
  word: string,
  correct: boolean,
  deckId?: string | null
): Promise<void> => {
  const user = await getCurrentUser()
  if (!user) return

  const { error } = await supabase.from("quiz_results").insert({
    user_id: user.id,
    word,
    correct,
    deck_id: deckId ?? null,
  })

  if (error) {
    console.error("saveQuizResult error:", error)
  }
}

/* =========================================
 ④ Premium判定（subscriptions or is_tester）
========================================= */
export const getUserPlan = async (): Promise<"premium" | "free"> => {
  const user = await getCurrentUser()
  if (!user) return "free"

  const [{ data: profile }, { data: sub }] = await Promise.all([
    supabase.from("profiles").select("is_tester").eq("id", user.id).maybeSingle(),
    supabase.from("subscriptions").select("status").eq("user_id", user.id).maybeSingle(),
  ])

  if (profile?.is_tester) return "premium"

  // Stripe status: active / trialing / past_due / canceled / incomplete / ...
  // premium 扱い: active と trialing のみ（past_due は支払い失敗中なので premium から外す）
  if (sub?.status === "active" || sub?.status === "trialing") return "premium"

  return "free"
}

/* =========================================
 ⑥ 保存一覧取得（辞書データは取らない）
========================================= */
/* =========================================
 保存済み単語一覧 (軽量版): dictionary_cache は含まない。
 /wordlist の初期描画に必要な項目だけを返す。dictionary は後段で
 fetchWordDictionaries を呼び出して visible batch ぶんだけ引く。
========================================= */
export type SavedWordMetaRow = {
  saved_id: string
  word_id: string
  word: string
  pinned_sense_id: string | null
  created_at: string
}

export const fetchSavedWordsMeta = async (userId: string): Promise<SavedWordMetaRow[]> => {
  const { data, error } = await supabase
    .from('saved_words')
    .select(`id, word_id, pinned_sense_id, created_at, words(word)`)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(5000)
  if (error) {
    console.error('fetchSavedWordsMeta error:', error)
    return []
  }
  const rows = (data ?? []) as unknown as Array<{
    id: string
    word_id: string
    pinned_sense_id: string | null
    created_at: string | null
    words: { word: string } | null
  }>
  return rows
    .map((r) => ({
      saved_id: r.id,
      word_id: r.word_id,
      word: r.words?.word ?? '',
      pinned_sense_id: r.pinned_sense_id ?? null,
      created_at: r.created_at ?? '',
    }))
    .filter((r) => !!r.word)
}

/**
 * 指定した word[] だけ dictionary_cache を引く。PostgREST embed で
 * words → dictionary_cache を 1 リクエスト/chunk に畳んでいる
 * (以前は words → id 引き → dictionary_cache 引きの 2 段直列だった)。
 * 500 語ごとに chunk 分割 + Promise.all で並列。
 */
export const fetchWordDictionaries = async (
  words: string[],
): Promise<Map<string, SavedWordDictionary | null>> => {
  if (words.length === 0) return new Map()
  const CHUNK = 500
  const out = new Map<string, SavedWordDictionary | null>()
  const chunks: Array<Promise<void>> = []
  for (let i = 0; i < words.length; i += CHUNK) {
    const slice = words.slice(i, i + CHUNK)
    chunks.push(
      (async () => {
        const { data } = await supabase
          .from('words')
          .select('word, dictionary_cache(payload)')
          .in('word', slice)
        const rows = (data ?? []) as unknown as Array<{
          word: string
          dictionary_cache:
            | { payload: SavedWordDictionary | null }
            | Array<{ payload: SavedWordDictionary | null }>
            | null
        }>
        for (const r of rows) {
          let payload: SavedWordDictionary | null = null
          if (Array.isArray(r.dictionary_cache)) {
            payload = r.dictionary_cache[0]?.payload ?? null
          } else if (r.dictionary_cache) {
            payload = r.dictionary_cache.payload ?? null
          }
          out.set(r.word, payload)
        }
      })(),
    )
  }
  await Promise.all(chunks)
  return out
}

/** 1 語だけの保存状態。保存していなければ null */
export const fetchSavedWord = async (
  userId: string,
  word: string,
): Promise<{ saved_id: string; pinned_sense_id: string | null } | null> => {
  const { data } = await supabase
    .from('saved_words')
    .select('id, pinned_sense_id, words!inner(word)')
    .eq('user_id', userId)
    .eq('words.word', word)
    .limit(1)
    .maybeSingle()
  return data ? { saved_id: data.id, pinned_sense_id: data.pinned_sense_id ?? null } : null
}

/* =========================================
 word 文字列配列から QuizEntry (word + dictionary) を組み立てる
 - words に無い word は返さない。dictionary_cache に無い word は dictionary=null で返す
========================================= */
export type QuizEntryLite = {
  word: string
  dictionary: SavedWordDictionary | null
  pinned_sense_id: null
}

export const fetchQuizEntriesByWords = async (
  words: string[],
): Promise<QuizEntryLite[]> => {
  const dicts = await fetchWordDictionaries(words)
  return [...dicts].map(([word, dictionary]) => ({ word, dictionary, pinned_sense_id: null }))
}

/* =========================================
 「最近学習した単語」用の候補取得
 - quiz_results を answered_at desc で取得 (最大500行)
 - Free プランなら Premium デッキ由来の word を除外
 - 重複除去 → 直近 limit 語 (デフォルト20)
 - 各語の wrongCount / latestAt も返す (呼び出し側で優先度ソート)
========================================= */
export type RecentQuizWord = {
  word: string
  wrongCount: number
  latestAt: string
}

export const fetchRecentQuizWords = async (
  userId: string,
  plan: Plan | Promise<Plan>,
  limit = 20,
): Promise<RecentQuizWord[]> => {
  const { data: qrRows } = await supabase
    .from('quiz_results')
    .select('word, correct, answered_at')
    .eq('user_id', userId)
    .not('word', 'like', SPEAKING_KEY_PATTERN)
    .order('answered_at', { ascending: false })
    .limit(500)
  const qr = ((qrRows ?? []) as { word: string; correct: boolean; answered_at: string }[])
    .filter((r) => r.word)
  if (qr.length === 0) return []

  const wrongByWord = new Map<string, number>()
  for (const r of qr) {
    if (!r.correct) wrongByWord.set(r.word, (wrongByWord.get(r.word) ?? 0) + 1)
  }

  const excluded = (await plan) === 'free'
    ? await fetchPremiumDeckWords([...new Set(qr.map((r) => r.word))])
    : new Set<string>()

  const seen = new Set<string>()
  const results: RecentQuizWord[] = []
  for (const r of qr) {
    if (excluded.has(r.word)) continue
    if (seen.has(r.word)) continue
    seen.add(r.word)
    results.push({
      word: r.word,
      wrongCount: wrongByWord.get(r.word) ?? 0,
      latestAt: r.answered_at,
    })
    if (results.length >= limit) break
  }
  return results
}

/* =========================================
 保存フレーズ一覧取得（saved_phrase_cards + phrase_cards）
========================================= */
export type SavedPhraseRow = {
  saved_id: string
  phrase_card_id: string
  phrase: string
  meaning_ja: string | null
  meaning_en: string | null
  example_en: string | null
  example_ja: string | null
  example_en_highlight: string[] | null
  example_ja_highlight: string[] | null
  type: string | null
  register: string | null
  locale: string | null
  senses: unknown
  created_at: string
}

export const fetchSavedPhrases = async (userId: string): Promise<SavedPhraseRow[]> => {
  type Row = {
    id: string
    phrase_card_id: string
    phrase_cards: {
      id: string
      phrase: string
      meaning_ja: string | null
      meaning_en: string | null
      example_en: string | null
      example_ja: string | null
      example_en_highlight: string[] | null
      example_ja_highlight: string[] | null
      type: string | null
      register: string | null
      locale: string | null
      senses: unknown
      skip_reason: string | null
      owner_user_id: string | null
      created_at: string | null
    } | null
  }

  // 1回の応答は1,000行までなので、保存が多い人のぶんはページを分けて全部読む
  const PAGE_SIZE = 1000
  const rows: Row[] = []
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from('saved_phrase_cards')
      .select(`
        id,
        phrase_card_id,
        phrase_cards (
          id, phrase, meaning_ja, meaning_en, example_en, example_ja, example_ja_highlight, example_en_highlight:senses->0->example_en_highlight,
          type, register, locale, senses, skip_reason, owner_user_id, created_at
        )
      `)
      .eq('user_id', userId)
      .order('id')
      .range(from, from + PAGE_SIZE - 1)

    if (error) {
      console.error('fetchSavedPhrases error:', error)
      return []
    }
    const page = (data ?? []) as unknown as Row[]
    rows.push(...page)
    if (page.length < PAGE_SIZE) break
  }

  // 持ち主のいるカードは辞書に載せない表現 (skip_reason あり) だが、本人の単語帳には出す
  return rows
    .filter((r) => r.phrase_cards && (!r.phrase_cards.skip_reason || r.phrase_cards.owner_user_id === userId))
    .map((r) => ({
      saved_id: r.id,
      phrase_card_id: r.phrase_card_id,
      phrase: r.phrase_cards!.phrase,
      meaning_ja: r.phrase_cards!.meaning_ja,
      meaning_en: r.phrase_cards!.meaning_en,
      example_en: r.phrase_cards!.example_en,
      example_ja: r.phrase_cards!.example_ja,
      example_en_highlight: r.phrase_cards!.example_en_highlight ?? null,
      example_ja_highlight: r.phrase_cards!.example_ja_highlight ?? null,
      type: r.phrase_cards!.type,
      register: r.phrase_cards!.register,
      locale: r.phrase_cards!.locale,
      senses: r.phrase_cards!.senses,
      created_at: r.phrase_cards!.created_at ?? '',
    }))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
}

/* =========================================
 ③ デッキ単語取得（deck_words + dictionary_cache）
========================================= */

export type DeckWordEntry = {
  word: string
  position: number
  meaning: string | null
  example: string | null
  example_translation: string | null
  rank: string | null
  pinned_sense_id: string | null
  dictionary: SavedWordDictionary | null
  // フレーズデッキ用。phrase_card_id が set の行は phrase_cards から中身を引く
  // (dictionary_cache / Oxford は参照しない)。
  phrase_card_id?: string | null
  phrase_meaning_ja?: string | null
  phrase_meaning_en?: string | null
  phrase_example_en?: string | null
  phrase_example_ja?: string | null
  phrase_example_en_highlight?: string[] | null
  phrase_example_ja_highlight?: string[] | null
  phrase_type?: string | null
  phrase_locale?: string | null
  // 瞬間英作文の行だけに入る
  speaking?: SpeakingInfo | null
  audio_url?: string | null
}

type DeckWordRow = {
  word: string
  position: number
  meaning: string | null
  example: string | null
  example_translation: string | null
  rank: string | null
  pinned_sense_id: string | null
  phrase_card_id: string | null
}

type PhraseCardsRow = {
  id: string
  phrase: string
  meaning_ja: string | null
  meaning_en: string | null
  example_en: string | null
  example_ja: string | null
  example_en_highlight: string[] | null
  example_ja_highlight: string[] | null
  type: string | null
  locale: string | null
}

// 2,000 語超のデッキ (英検 1 級 ≈ 2,200 語) にも耐えられるよう、
// deck_words は range で分割 (先頭 1 page を count=exact で叩いて総数を得て、
// 残りを並列取得)、words / dictionary_cache も .in() チャンクを Promise.all で並列。
export const fetchDeckWords = async (deckId: string): Promise<DeckWordEntry[]> => {
  const RANGE_CHUNK = 1000
  const WORDS_CHUNK = 500
  const DICT_CHUNK = 200

  const first = await supabase
    .from('deck_words')
    .select('word, position, meaning, example, example_translation, rank, pinned_sense_id, phrase_card_id', {
      count: 'exact',
    })
    .eq('deck_id', deckId)
    .order('position', { ascending: true })
    .range(0, RANGE_CHUNK - 1)
  if (first.error) return []
  const firstRows = (first.data ?? []) as DeckWordRow[]
  if (firstRows.length === 0) return []
  const total = first.count ?? firstRows.length

  const restRanges: Array<[number, number]> = []
  for (let from = RANGE_CHUNK; from < total; from += RANGE_CHUNK) {
    restRanges.push([from, Math.min(from + RANGE_CHUNK - 1, total - 1)])
  }
  const restRows = (
    await Promise.all(
      restRanges.map(async ([a, b]) => {
        const { data } = await supabase
          .from('deck_words')
          .select('word, position, meaning, example, example_translation, rank, pinned_sense_id, phrase_card_id')
          .eq('deck_id', deckId)
          .order('position', { ascending: true })
          .range(a, b)
        return (data ?? []) as DeckWordRow[]
      })
    )
  ).flat()
  const deckRows = [...firstRows, ...restRows]

  // 単語エントリ (phrase_card_id が null) は従来通り dictionary_cache を引く。
  // フレーズエントリ (phrase_card_id が set) は phrase_cards から中身を引く。
  // Oxford / /resolve は経路として存在しない。
  const wordEntries = deckRows.filter(r => !r.phrase_card_id)
  const phraseIds = deckRows.map(r => r.phrase_card_id).filter((id): id is string => !!id)

  // deck 側は "Earth" "DNA" のように大文字始まり、words 側は小文字で登録されていることがある。
  // 両方の表記で引いておき、行ごとに辞書キャッシュがある方を使う。
  const wordTexts = [...new Set(wordEntries.flatMap(r => [r.word, r.word.toLowerCase()]))]
  const wordChunkPromises: Array<Promise<Array<{ id: string; word: string }>>> = []
  for (let i = 0; i < wordTexts.length; i += WORDS_CHUNK) {
    const slice = wordTexts.slice(i, i + WORDS_CHUNK)
    wordChunkPromises.push(
      (async () => {
        const { data } = await supabase
          .from('words')
          .select('id, word')
          .in('word', slice)
        return (data ?? []) as Array<{ id: string; word: string }>
      })()
    )
  }
  const [wordRows, phraseCardsData] = await Promise.all([
    Promise.all(wordChunkPromises).then(rr => rr.flat()),
    phraseIds.length > 0
      ? supabase
          .from('phrase_cards')
          .select('id, phrase, meaning_ja, meaning_en, example_en, example_ja, example_ja_highlight, example_en_highlight:senses->0->example_en_highlight, type, locale')
          .in('id', phraseIds)
          .limit(phraseIds.length)
          .then(({ data }) => (data ?? []) as PhraseCardsRow[])
      : Promise.resolve([] as PhraseCardsRow[]),
  ])
  const wordIdByWord = new Map<string, string>(wordRows.map(r => [r.word, r.id]))
  const phraseCardById = new Map<string, PhraseCardsRow>(phraseCardsData.map(p => [p.id, p]))

  const wordIds = [...wordIdByWord.values()]
  const dictChunkPromises: Array<Promise<Array<{ word_id: string; payload: unknown }>>> = []
  for (let i = 0; i < wordIds.length; i += DICT_CHUNK) {
    const slice = wordIds.slice(i, i + DICT_CHUNK)
    dictChunkPromises.push(
      (async () => {
        const { data } = await supabase
          .from('dictionary_cache')
          .select('word_id, payload')
          .in('word_id', slice)
        return (data ?? []) as Array<{ word_id: string; payload: unknown }>
      })()
    )
  }
  const cacheRows = (await Promise.all(dictChunkPromises)).flat()
  const cacheByWordId = new Map<string, SavedWordDictionary | null>(
    cacheRows.map(r => [r.word_id, (r.payload as SavedWordDictionary) ?? null])
  )

  return deckRows.map(row => {
    if (row.phrase_card_id) {
      const p = phraseCardById.get(row.phrase_card_id)
      return {
        word: row.word,
        position: row.position,
        meaning: row.meaning ?? null,
        example: row.example ?? null,
        example_translation: row.example_translation ?? null,
        rank: row.rank ?? null,
        pinned_sense_id: null,
        dictionary: null,
        phrase_card_id: row.phrase_card_id,
        phrase_meaning_ja: p?.meaning_ja ?? null,
        phrase_meaning_en: p?.meaning_en ?? null,
        phrase_example_en: p?.example_en ?? null,
        phrase_example_ja: p?.example_ja ?? null,
        phrase_example_en_highlight: p?.example_en_highlight ?? null,
        phrase_example_ja_highlight: p?.example_ja_highlight ?? null,
        phrase_type: p?.type ?? null,
        phrase_locale: p?.locale ?? null,
      }
    }
    const rawDictionary =
      cacheByWordId.get(wordIdByWord.get(row.word) ?? '') ??
      cacheByWordId.get(wordIdByWord.get(row.word.toLowerCase()) ?? '') ??
      null
    const dictionary = applyDeckOverridesToDictionary(rawDictionary, {
      pinnedSenseId: row.pinned_sense_id ?? null,
      meaning: row.meaning ?? null,
      example: row.example ?? null,
      exampleTranslation: row.example_translation ?? null,
    })
    return {
      word: row.word,
      position: row.position,
      meaning: row.meaning ?? null,
      example: row.example ?? null,
      example_translation: row.example_translation ?? null,
      rank: row.rank ?? null,
      pinned_sense_id: row.pinned_sense_id ?? null,
      dictionary,
    }
  })
}

/* =========================================
 アクティビティログ（草）
========================================= */

function localDateStr(): string {
  // YYYY-MM-DD をローカルタイムゾーンで返す
  return new Date().toLocaleDateString('sv')
}

// 同じ人・同じ日の記録と読み込みは 1 回で足りる。画面を移るたびに AppShell / Header /
// Dashboard がそれぞれ呼ぶので、結果を使い回す。失敗したときは次の呼び出しでやり直す。
const recordedDays = new Map<string, Promise<boolean>>()
const activityLogs = new Map<string, Promise<string[] | null>>()

export async function recordActivity(userId: string): Promise<boolean> {
  const today = localDateStr()
  const key = `${userId}:${today}`
  let recorded = recordedDays.get(key)
  if (!recorded) {
    recorded = (async () => {
      const { error } = await supabase
        .from('user_activity_log')
        .upsert({ user_id: userId, activity_date: today }, { onConflict: 'user_id,activity_date' })
      if (error) recordedDays.delete(key)
      return !error
    })()
    recordedDays.set(key, recorded)
  }
  return recorded
}

async function readActivityLog(userId: string): Promise<string[] | null> {
  const oneYearAgo = new Date()
  oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1)
  const { data, error } = await supabase
    .from('user_activity_log')
    .select('activity_date')
    .eq('user_id', userId)
    .gte('activity_date', oneYearAgo.toLocaleDateString('sv'))
    .order('activity_date', { ascending: false })
    .limit(400)
  return error ? null : (data ?? []).map(r => r.activity_date as string)
}

/** ログインした日を新しい順に返す。今日の分もここで記録する */
export async function getActivityLog(userId: string): Promise<string[]> {
  const today = localDateStr()
  const key = `${userId}:${today}`
  let log = activityLogs.get(key)
  if (!log) {
    log = Promise.all([readActivityLog(userId), recordActivity(userId)]).then(([dates, recorded]) => {
      if (!dates || !recorded) activityLogs.delete(key)
      if (!dates) return null
      return recorded && !dates.includes(today) ? [today, ...dates] : dates
    })
    activityLogs.set(key, log)
  }
  return (await log) ?? []
}

export function calcStreak(dates: string[]): number {
  if (dates.length === 0) return 0
  const sorted = [...dates].sort().reverse()
  const today = localDateStr()
  const d = new Date(); d.setDate(d.getDate() - 1)
  const yesterday = d.toLocaleDateString('sv')

  // 今日または昨日から連続していない場合はストリーク0
  if (sorted[0] !== today && sorted[0] !== yesterday) return 0

  let streak = 0
  let expected = sorted[0]
  for (const d of sorted) {
    if (d === expected) {
      streak++
      const prev = new Date(expected)
      prev.setDate(prev.getDate() - 1)
      expected = prev.toLocaleDateString('sv')
    } else {
      break
    }
  }
  return streak
}

/* =========================================
 本人だけに見えるデッキ（decks.owner_user_id）
========================================= */
export type OwnedDeckData = {
  deck: {
    id: string
    slug: string | null
    name: string
    label: string
    description: string | null
    is_premium: boolean
  }
  entries: DeckWordEntry[]
}

export const fetchOwnedDeck = async (slug: string, userId: string): Promise<OwnedDeckData | null> => {
  const { data: deck, error } = await supabase
    .from('decks')
    .select('id, slug, name, label, description, is_premium')
    .eq('slug', slug)
    .eq('owner_user_id', userId)
    .limit(1)
    .maybeSingle()
  if (error) throw error
  if (!deck) return null

  // Supabase は 1 回に 1,000 件までしか返さない
  const PAGE_SIZE = 1000
  const entries: DeckWordEntry[] = []
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error: wordsError } = await supabase
      .from('deck_words')
      .select('word, position, meaning, example, example_translation, rank, pinned_sense_id, speaking, audio_url')
      .eq('deck_id', deck.id)
      .order('position')
      .range(from, from + PAGE_SIZE - 1)
    if (wordsError) throw wordsError
    entries.push(...data.map(row => ({ ...row, dictionary: null })))
    if (data.length < PAGE_SIZE) return { deck, entries }
  }
}
