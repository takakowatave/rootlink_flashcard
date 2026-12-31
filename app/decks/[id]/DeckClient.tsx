'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useProgressRouter } from '@/lib/navigationProgress'
import { getCurrentUser } from '@/lib/currentUser'
import { supabase } from '@/lib/supabaseClient'
import { fetchDeckWords, fetchOwnedDeck, fetchSavedWordsMeta, fetchWordDictionaries, getUserPlan, saveQuizResult, toggleSaveStatus, type DeckWordEntry } from '@/lib/supabaseApi'
import { fetchQuizSettings, saveQuizSettings, QUIZ_SETTINGS_DEFAULTS } from '@/lib/quizSettings'
import Button from '@/components/Button'
import PageHeader from '@/components/PageHeader'
import EntryCard from '@/components/EntryCard'
import PhraseCard from '@/components/PhraseCard'
import { fetchSavedPhraseCardIds, savePhraseCards, unsavePhraseCard } from '@/lib/phraseSave'
import WordDetailModal from '@/components/WordDetailModal'
import { buildPronunciation, buildSenses } from '@/lib/dictionaryRender'
import type { DisplayLocale } from '@/types/DisplayLocale'
import { DISPLAY_LOCALE_STORAGE_KEY, DISPLAY_LOCALE_EVENT_NAME } from '@/types/DisplayLocale'
import { detectDisplayLocale } from '@/lib/displayLocale'
import { messages } from '@/lib/i18n/messages'
import QuizSession, { buildQuizCards } from '@/components/QuizSession'
import type { QuizEntry } from '@/components/QuizSession'
import { type QuizScope } from '@/components/QuizScopeSelector'
import { classifyQuizStatus, classifyForDonut, filterKeysByScope, prioritizeUntouched, type WordStatus } from '@/lib/quizScope'
import { fetchQuizHistory } from '@/lib/quizHistory'
import QuizProgressPanel from '@/components/QuizProgressPanel'
import ChapterListItem from '@/components/ChapterListItem'
import CardShell from '@/components/CardShell'
import SignupRequiredModal from '@/components/SignupRequiredModal'
import { ensureNativeGuestSession } from '@/lib/ensureNativeGuestSession'
import UpgradeModal from '@/components/UpgradeModal'
import NativePaywall from '@/components/NativePaywall'
import { isNativePlatform } from '@/lib/isNativePlatform'
import { decidePaywallVariant, type PaywallVariant } from '@/lib/paywall'
import { chapterSizeOf, chapterOfPosition, chapterCount, isChapterLocked, freeChapterCount } from '@/lib/chapters'
import { phraseIllustrationSrc } from '@/lib/phraseIllustration'
import { deckHeaderTitle } from '@/lib/deckDisplay'
import { buildSpeakingSections, RECENT_SPEAKING_COUNT } from '@/lib/speaking'
import toast from 'react-hot-toast'

type DeckInfo = {
  id: string
  slug: string | null
  name: string
  label: string
  description: string | null
  is_premium: boolean
}

const INITIAL_VISIBLE = 30
const LOAD_MORE_STEP = 30

export default function DeckClient({
  deck,
  initialEntries = [],
  chapter = null,
  totalWordsHint,
  basePath = '/decks',
}: {
  deck: DeckInfo
  initialEntries?: DeckWordEntry[]
  /** null → デッキ画面、number → その章の画面 */
  chapter?: number | null
  /**
   * 章画面のときに親から渡す、デッキ全体の総単語数。
   * 章画面は initialEntries に 50 語しか含まないので、totalChapters をここから算出する。
   * デッキ画面 (chapter=null) では initialEntries.length が deck 全体なので不要。
   */
  totalWordsHint?: number
  /** 章へのリンクの前半。本人だけのデッキは /my-decks */
  basePath?: string
}) {
  const router = useProgressRouter()
  const [entries, setEntries] = useState<DeckWordEntry[]>(initialEntries)
  const [loading, setLoading] = useState(initialEntries.length === 0)
  const [wordStatus, setWordStatus] = useState<Map<string, WordStatus>>(new Map())
  const [wrongCounts, setWrongCounts] = useState<Map<string, number>>(new Map())
  const [lastSeen, setLastSeen] = useState<Map<string, string>>(new Map())
  const [quizEntries, setQuizEntries] = useState<QuizEntry[] | null>(null)
  const [quizScope, setQuizScope] = useState<QuizScope>('all')
  const [quizDefaultMode, setQuizDefaultMode] = useState<'example' | 'word'>(QUIZ_SETTINGS_DEFAULTS.defaultMode)
  const [quizCount, setQuizCount] = useState(QUIZ_SETTINGS_DEFAULTS.questionCount)
  const [quizAutoAudio, setQuizAutoAudio] = useState(QUIZ_SETTINGS_DEFAULTS.autoPlayAudio)
  const [quizAutoHeadword, setQuizAutoHeadword] = useState(QUIZ_SETTINGS_DEFAULTS.autoPlayHeadword)
  const [userId, setUserId] = useState<string | null>(null)
  const [isAuthed, setIsAuthed] = useState<boolean>(false)
  const [showSignupModal, setShowSignupModal] = useState(false)
  const [showUpgradeModal, setShowUpgradeModal] = useState(false)
  const [paywallVariant, setPaywallVariant] = useState<Exclude<PaywallVariant, 'none'> | null>(null)
  const [plan, setPlan] = useState<'premium' | 'free' | null>(null)
  const [savedWords, setSavedWords] = useState<Set<string>>(new Set())
  const [savedPhraseIds, setSavedPhraseIds] = useState<Set<string>>(new Set())
  const [selectedEntry, setSelectedEntry] = useState<DeckWordEntry | null>(null)
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE)
  const [lastPlayedChapter, setLastPlayedChapter] = useState<number | null>(null)
  // Native 判定は client-only。SSR / 初期 client render では false 扱いにして
  // Web 前提の HTML を出す (SEO のために章単語リストは HTML に含めたい)。
  // Capacitor 実行時は mount 直後の useEffect で true に反転し、単語リストを畳む。
  const [isNative, setIsNative] = useState(false)

  const openWord = useCallback((entry: DeckWordEntry) => {
    setSelectedEntry(entry)
  }, [])
  // SSR で initial entries を出せるようになったので、
  // 初期値は server と client で必ず一致させる（hydration mismatch 回避）。
  // localStorage の値は mount 後に反映する。
  const [displayLocale, setDisplayLocale] = useState<DisplayLocale>('ja')
  const dt = messages[displayLocale].deckDetail
  const ct = messages[displayLocale].common
  const st = messages[displayLocale].quizSession

  useEffect(() => {
    setIsNative(isNativePlatform())
  }, [])

  useEffect(() => {
    // 初回マウント: localStorage 未保存ならブラウザ言語を使う。
    const detected = detectDisplayLocale()
    if (detected !== displayLocale) setDisplayLocale(detected)
    const handler = () => {
      const s = localStorage.getItem(DISPLAY_LOCALE_STORAGE_KEY) as DisplayLocale | null
      if (s) setDisplayLocale(s)
    }
    window.addEventListener(DISPLAY_LOCALE_EVENT_NAME, handler)
    return () => window.removeEventListener(DISPLAY_LOCALE_EVENT_NAME, handler)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 瞬間英作文のデッキ。行の中身は単語ではなく文なので、単語向けの表示と読み込みを省く
  const isSpeaking = initialEntries.some(e => e.speaking)
  // 瞬間英作文は 50 語ごとの章ではなく、会話した月ごとに分ける
  const sections = useMemo(
    () => (isSpeaking ? buildSpeakingSections(entries, displayLocale) : null),
    [isSpeaking, entries, displayLocale],
  )
  const sectionNoByWord = useMemo(
    () => new Map((sections ?? []).flatMap((s, i) => s.words.map(word => [word, i + 1] as const))),
    [sections],
  )
  const chapterOf = useCallback(
    (e: DeckWordEntry) => sectionNoByWord.get(e.word) ?? chapterOfPosition(e.position, deck.label),
    [sectionNoByWord, deck.label],
  )
  const chapterLabel = (n: number) => sections?.[n - 1]?.label ?? `Chapter ${String(n).padStart(2, '0')}`

  const loadStatus = useCallback(async (data: DeckWordEntry[], userId: string) => {
    const progress = classifyQuizStatus(await fetchQuizHistory(userId), data.map(e => e.word))
    setLastSeen(progress.lastSeen)
    setWordStatus(progress.status)
    setWrongCounts(progress.wrongCount)
    return progress
  }, [])

  const loadSavedWords = useCallback(async (userId: string, deckWords: string[]) => {
    if (deckWords.length === 0) { setSavedWords(new Set()); return }
    const inDeck = new Set(deckWords)
    const saved = await fetchSavedWordsMeta(userId)
    setSavedWords(new Set(saved.map(r => r.word).filter(w => inDeck.has(w))))
  }, [])

  const loadLastPlayedChapter = useCallback(async (userId: string, allEntries: DeckWordEntry[]) => {
    if (allEntries.length === 0) { setLastPlayedChapter(null); return }
    const { data } = await supabase
      .from('quiz_results')
      .select('word, answered_at')
      .eq('user_id', userId)
      .eq('deck_id', deck.id)
      .order('answered_at', { ascending: false })
      .limit(1)
    const lastWord = (data ?? [])[0]?.word as string | undefined
    if (!lastWord) { setLastPlayedChapter(null); return }
    const hit = allEntries.find(e => e.word === lastWord)
    if (!hit) { setLastPlayedChapter(null); return }
    setLastPlayedChapter(chapterOf(hit))
  }, [deck.id, chapterOf])

  const reload = useCallback(async () => {
    // entries は SSR で initialEntries が渡ってくる (Data Cache DAY で再検証) ため、
    // client 側では再取得しない。ユーザー固有状態 (auth / quiz_results / saved_words /
    // last chapter / plan / settings) だけを並列で叩く。initialEntries が空のとき
    // (SSR 失敗など) のみ fallback として fetchDeckWords する。
    const [user, refreshedEntries] = await Promise.all([
      getCurrentUser(),
      initialEntries.length === 0 ? fetchDeckWords(deck.id) : Promise.resolve(null),
    ])
    const data = refreshedEntries ?? initialEntries
    if (refreshedEntries) setEntries(refreshedEntries)
    setIsAuthed(!!user)
    if (user) {
      setUserId(user.id)
      const uid = user.id
      // 「前回の続き」CTA はデッキ画面でしか使わないので、章画面では lastPlayedChapter
      // のフェッチをスキップして 1 リクエスト削る。
      const results = await Promise.all([
        data.length > 0
          ? loadStatus(data, uid).catch(e => console.error('学習の記録を読めませんでした:', e))
          : Promise.resolve(),
        loadSavedWords(uid, isSpeaking ? [] : data.map(e => e.word)),
        data.some(e => e.phrase_card_id)
          ? fetchSavedPhraseCardIds(uid).then(ids => setSavedPhraseIds(new Set(ids)))
          : Promise.resolve(),
        chapter == null ? loadLastPlayedChapter(uid, data) : Promise.resolve(),
        getUserPlan(),
        fetchQuizSettings(uid),
      ] as const)
      const [, , , , userPlan, settings] = results
      setPlan(userPlan)
      setQuizDefaultMode(settings.defaultMode)
      setQuizCount(settings.questionCount)
      setQuizAutoAudio(settings.autoPlayAudio)
      setQuizAutoHeadword(settings.autoPlayHeadword)
    } else {
      setPlan('free')
    }
    setLoading(false)
  }, [deck.id, chapter, initialEntries, isSpeaking, loadStatus, loadSavedWords, loadLastPlayedChapter])

  useEffect(() => {
    toast.dismiss()
    reload()
  }, [reload])

  const handleToggleSave = async (entry: DeckWordEntry) => {
    if (!isAuthed) {
      const ok = await ensureNativeGuestSession()
      if (!ok) { setShowSignupModal(true); return }
      // ensureNativeGuestSession 後は useAuthReload の SIGNED_IN で isAuthed が追従する。
      // 直後のタップで通常経路に乗る。
      return
    }
    if (entry.phrase_card_id) {
      const id = entry.phrase_card_id
      const uid = userId ?? (await getCurrentUser())?.id
      if (!uid) { setShowSignupModal(true); return }
      const wasSaved = savedPhraseIds.has(id)
      const ok = wasSaved ? await unsavePhraseCard(uid, id) : await savePhraseCards(uid, [id])
      if (!ok) { toast.error(ct.actionFailed); return }
      setSavedPhraseIds(prev => {
        const s = new Set(prev)
        if (wasSaved) s.delete(id); else s.add(id)
        return s
      })
      return
    }
    const result = await toggleSaveStatus({ word: entry.word, dictionary: entry.dictionary ?? undefined })
    if (!result.success) { toast.error(ct.actionFailed); return }
    setSavedWords(prev => {
      const s = new Set(prev)
      if (s.has(entry.word)) s.delete(entry.word); else s.add(entry.word)
      return s
    })
  }

  // 章画面は entries が 50 語しかないので、親から渡された totalWordsHint (デッキ全体の
  // 総語数) を使って totalChapters を出す。デッキ画面は entries が全件なのでそちら。
  const totalChapters = useMemo(
    () => sections?.length ?? chapterCount(totalWordsHint ?? entries.length, deck.label),
    [sections, totalWordsHint, entries.length, deck.label],
  )

  // 未課金かつ is_premium なデッキは freeChapterCount() までしか出題対象にしない。
  // premium (getUserPlan === 'premium' = 課金 or is_tester) は全開放。
  // is_premium=false のデッキも全開放。
  const unlockedChapterCount = useMemo(() => {
    if (plan === 'premium') return totalChapters
    if (!deck.is_premium) return totalChapters
    return freeChapterCount(deck, totalChapters)
  }, [plan, deck, totalChapters])
  const hasLockedChapters = unlockedChapterCount < totalChapters

  // 章スコープの entries:
  //   章画面: その章の 50 語だけ
  //   デッキ画面: 「全章を解く」用に、未課金でロックされている章の語は除外する
  const scopedEntries = useMemo(() => {
    if (chapter != null) return entries.filter(e => chapterOf(e) === chapter)
    return entries.filter(e => chapterOf(e) <= unlockedChapterCount)
  }, [entries, chapter, unlockedChapterCount, chapterOf])

  // 章画面はクイズ開始があるので dictionary_cache が入ってる語だけを quiz 対象にする。
  // デッキ画面も 「全章を解く」でクイズを開始するので dictionary を持つ語のみ。
  // フレーズエントリ (phrase_card_id set) は dictionary=null でも phrase_cards の
  // 中身で出題できるので対象に含める。
  const availableEntries = chapter == null
    ? scopedEntries
    : scopedEntries.filter(e => !!e.dictionary || !!e.phrase_card_id || !!e.speaking)
  const availableCount = availableEntries.length

  const hardWords = availableEntries.filter(e => (wrongCounts.get(e.word) ?? 0) >= 2)
  const reviewWords = availableEntries.filter(
    e => wordStatus.get(e.word) === 'review' && (wrongCounts.get(e.word) ?? 0) < 2,
  )
  const unseenWords = availableEntries.filter(e => wordStatus.get(e.word) === 'unseen')

  const { mastered: masteredCount, review: reviewCount, hard: hardCount, unseen: unseenCount } =
    classifyForDonut(wordStatus, wrongCounts, scopedEntries.map(e => e.word))

  const scopeSource: Record<QuizScope, typeof availableEntries> = {
    all: availableEntries,
    unseen: unseenWords,
    review: reviewWords,
    hard: hardWords,
    recent: availableEntries,
  }

  const currentChapterLocked = chapter != null
    && isChapterLocked(chapter, deck, totalChapters, plan)

  // 章画面: その章がロックされていれば isLocked
  // デッキ画面: 全章を解くは解放章だけで開始するので isLocked は false 固定
  const isLocked = chapter == null ? false : currentChapterLocked

  // デッキ画面で選んだ出題範囲 (?scope=) を、記録を読み終えてから 1 回だけ反映する。
  // この章に対象が 1 つも無いときはランダムのまま。
  const scopeInherited = useRef(false)
  useEffect(() => {
    if (chapter == null || scopeInherited.current || wordStatus.size === 0) return
    scopeInherited.current = true
    const scope = new URLSearchParams(window.location.search).get('scope')
    if ((scope === 'unseen' || scope === 'review' || scope === 'hard') && scopeSource[scope].length > 0) {
      setQuizScope(scope)
    }
  }, [chapter, wordStatus, scopeSource])

  // scope 変更で対象数が減ったら count を max に丸める
  useEffect(() => {
    const max = Math.min(100, scopeSource[quizScope].length)
    if (max > 0 && quizCount > max) setQuizCount(max)
  }, [quizScope, scopeSource, quizCount])

  const openPaywall = useCallback(async () => {
    if (isNativePlatform()) {
      if (!userId) return
      const variant = await decidePaywallVariant(userId)
      if (variant !== 'none') setPaywallVariant(variant)
    } else {
      setShowUpgradeModal(true)
    }
  }, [userId])

  // 画面を開いたままでも古い文や解いた文を出さないよう、始めるたびに文と記録を読み直す。
  // 読めなければ手元のもので選ぶ (答えた分は handleQuizAnswer が反映済み)。
  const loadLatest = useCallback(async () => {
    let latestEntries = entries
    let progress = { status: wordStatus, wrongCount: wrongCounts, lastSeen }
    if (!userId) return { latestEntries, progress }
    try {
      if (isSpeaking && deck.slug) {
        latestEntries = (await fetchOwnedDeck(deck.slug, userId))?.entries ?? entries
        setEntries(latestEntries)
      }
      const saved = await loadStatus(latestEntries, userId)
      // 答えた直後で、まだ保存が届いていない分を足す
      const unsaved = Array.from(lastSeen).filter(([word]) => !saved.lastSeen.has(word))
      progress = {
        ...saved,
        status: new Map([...saved.status, ...unsaved.map(([word]) => [word, wordStatus.get(word) ?? 'review'] as const)]),
        lastSeen: new Map([...saved.lastSeen, ...unsaved]),
      }
      setWordStatus(progress.status)
      setLastSeen(progress.lastSeen)
    } catch (e) {
      console.error('最新の問題を読めませんでした:', e)
    }
    return { latestEntries, progress }
  }, [entries, wordStatus, wrongCounts, lastSeen, userId, isSpeaking, deck.slug, loadStatus])

  const isStarting = useRef(false)
  const startQuizWith = useCallback(async (pool: DeckWordEntry[]) => {
    if (!isAuthed) {
      const ok = await ensureNativeGuestSession()
      if (!ok) { setShowSignupModal(true); return }
      return
    }
    if (isLocked) { await openPaywall(); return }
    if (pool.length === 0 || isStarting.current) return
    isStarting.current = true
    const { latestEntries, progress } = await loadLatest().finally(() => { isStarting.current = false })
    const inScope = new Set(
      filterKeysByScope(pool.map(e => e.word), progress.status, progress.wrongCount, quizScope),
    )
    const sourceEntries = latestEntries.filter(e => inScope.has(e.word))
    if (sourceEntries.length === 0) { toast(dt.noneInScope); return }
    const take = Math.min(quizCount, sourceEntries.length)

    // デッキ画面 (chapter==null) は SSR で dictionary_cache を読まない軽量版を使っているので、
    // 全 entries が dictionary=null で来る。ここで一旦出題順に並べてから、実際に出題候補になる
    // ぶん (take*2 程度) だけ辞書を fetch して buildQuizCards に渡さないと 0 件になって
    // QuizSession が空配列で落ちる (Notion issue 3e4d9703-…-338a0f)。章画面は SSR で
    // その章の 50 語ぶんの dict が入っているので追加 fetch は要らない。
    const ordered = prioritizeUntouched(sourceEntries, progress.lastSeen, e => e.speaking?.phrase.toLowerCase() ?? e.word)
      .slice(0, take * 2)
    // フレーズエントリは phrase_cards から中身が入るので dictionary_cache を追加取得しない
    // (words 経由の解決も走らないので Oxford 経路には触れない)。
    const missingWords = ordered.filter(e => !e.dictionary && !e.phrase_card_id && !e.speaking).map(e => e.word)
    let enriched = ordered
    if (missingWords.length > 0) {
      const fetched = await fetchWordDictionaries(missingWords)
      enriched = ordered.map(e => (
        e.dictionary || e.phrase_card_id ? e : { ...e, dictionary: fetched.get(e.word) ?? null }
      ))
    }
    const cards = buildQuizCards(enriched).slice(0, take)
    if (cards.length === 0) {
      toast.error(dt.noQuizWords)
      return
    }
    const sessionEntries: QuizEntry[] = cards.map(c =>
      enriched.find(e => e.word === c.word) ?? { word: c.word, dictionary: null }
    )
    setQuizEntries(sessionEntries)
  }, [isAuthed, isLocked, openPaywall, quizCount, quizScope, loadLatest, dt])
  const startQuiz = () => startQuizWith(availableEntries)

  // 瞬間英作文のデッキ画面の一番上に出す、新しい文だけのまとまり
  const recentSentences = useMemo(
    () => (isSpeaking ? [...entries].sort((a, b) => a.position - b.position).slice(0, RECENT_SPEAKING_COUNT) : []),
    [isSpeaking, entries],
  )

  const handleQuizAnswer = useCallback(async (word: string, correct: boolean) => {
    setWordStatus(prev => new Map(prev).set(word, correct ? 'mastered' : 'review'))
    setLastSeen(prev => new Map(prev).set(word, new Date().toISOString()))
    if (!correct) setWrongCounts(prev => new Map(prev).set(word, (prev.get(word) ?? 0) + 1))
    await saveQuizResult(word, correct, deck.id)
  }, [deck.id, deck.label])

  // デッキ画面での「前回の続き」CTA: 前回チャプター or チャプター 1
  const resumeChapter = useMemo(() => {
    if (chapter != null) return null
    if (totalChapters === 0) return null
    const target = lastPlayedChapter ?? 1
    return Math.min(totalChapters, Math.max(1, target))
  }, [chapter, lastPlayedChapter, totalChapters])

  const deckHref = `${basePath}/${deck.slug ?? deck.id}`
  // 選んだ出題範囲は章の画面にも引き継ぐ
  const chapterHref = useCallback(
    (n: number) => `${deckHref}/chapters/${n}${quizScope === 'all' ? '' : `?scope=${quizScope}`}`,
    [deckHref, quizScope],
  )

  const handleResumeChapter = useCallback(async () => {
    if (!isAuthed) {
      const ok = await ensureNativeGuestSession()
      if (!ok) { setShowSignupModal(true); return }
      return
    }
    if (resumeChapter == null) return
    const locked = isChapterLocked(resumeChapter, deck, totalChapters, plan)
    if (locked) { await openPaywall(); return }
    router.push(chapterHref(resumeChapter))
  }, [isAuthed, resumeChapter, deck, totalChapters, plan, openPaywall, router, chapterHref])

  const handleChapterTap = useCallback(async (n: number) => {
    const locked = isChapterLocked(n, deck, totalChapters, plan)
    if (locked) {
      if (!isAuthed) {
        const ok = await ensureNativeGuestSession()
        if (!ok) { setShowSignupModal(true); return }
        return
      }
      await openPaywall()
      return
    }
    router.push(chapterHref(n))
  }, [deck, totalChapters, plan, isAuthed, openPaywall, router, chapterHref])

  // 章一覧はデッキ画面 / 章画面 の両方で描く (Figma 2961:7396)。
  // 章画面でも他の章に飛べる導線を出したいので、entries には全 deck_words メタが入っている前提。
  const chapters = useMemo(() => {
    const progressByChapter = new Map<number, { mastered: number; total: number }>()
    for (const e of entries) {
      const n = chapterOf(e)
      const bucket = progressByChapter.get(n) ?? { mastered: 0, total: 0 }
      bucket.total++
      if (wordStatus.get(e.word) === 'mastered') bucket.mastered++
      progressByChapter.set(n, bucket)
    }
    const list: Array<{ no: number; mastered: number; total: number; locked: boolean }> = []
    for (let n = 1; n <= totalChapters; n++) {
      const p = progressByChapter.get(n) ?? { mastered: 0, total: 0 }
      list.push({
        no: n,
        mastered: p.mastered,
        total: p.total || chapterSizeOf(deck.label),
        locked: isChapterLocked(n, deck, totalChapters, plan),
      })
    }
    return list
  }, [entries, wordStatus, totalChapters, deck, plan, chapterOf])

  if (quizEntries !== null) {
    return (
      <QuizSession
        initialCards={buildQuizCards(quizEntries)}
        entries={quizEntries}
        onQuit={() => setQuizEntries(null)}
        onAnswer={handleQuizAnswer}
        initialMode={quizDefaultMode}
        autoPlayExampleAudio={quizAutoAudio}
        autoPlayHeadwordAudio={quizAutoHeadword}
        deckId={deck.id}
      />
    )
  }

  const breadcrumbItems = chapter != null
    ? [
        { label: ct.home, href: '/' },
        { label: dt.breadcrumbList, href: '/decks' },
        { label: deck.name, href: deckHref },
        { label: chapterLabel(chapter) },
      ]
    : [
        { label: ct.home, href: '/' },
        { label: dt.breadcrumbList, href: '/decks' },
        { label: deck.name },
      ]

  // 履歴があるかどうかで primary の表示が切り替わる。履歴なし = Chapter 01 からはじめる (サブ無し)
  const hasResumeHistory = chapter == null && lastPlayedChapter != null

  // primary CTA
  //   デッキ画面: 履歴あり=「前回の続き / Chapter NN」/ 履歴なし=「Chapter 01からはじめる」(1 行)
  //   章画面   : 「はじめる」(ロック時は premium 誘導)
  const buttonLabel = loading
    ? st.loading
    : chapter == null
      ? (
          hasResumeHistory && resumeChapter != null
            ? (
                <span className="flex flex-col items-center leading-tight">
                  <span>{dt.continueLast}</span>
                  <span className="text-xs font-normal opacity-90">{chapterLabel(resumeChapter)}</span>
                </span>
              )
            : isSpeaking ? dt.start : dt.startChapter1
        )
      : isLocked
        ? dt.premiumStart
        : availableCount === 0
          ? dt.noWordData
          : dt.start

  const buttonDisabled = loading || (
    chapter == null
      ? totalChapters === 0
      : !isLocked && scopeSource[quizScope].length === 0
  )

  const onStart = chapter == null ? handleResumeChapter : startQuiz

  // secondary CTA (デッキ画面のみ)。「全章を解く」 outline。
  // ロック章あるときはサブに「Chapter 01〜NN」。全開放ならサブなし。
  const secondaryButtonLabel = chapter == null && !loading && availableCount > 0
    ? (
        hasLockedChapters
          ? (
              <span className="flex flex-col items-center leading-tight">
                <span>{dt.allChapters}</span>
                <span className="text-xs font-normal opacity-80">
                  Chapter 01〜{String(unlockedChapterCount).padStart(2, '0')}
                </span>
              </span>
            )
          : isSpeaking ? dt.allSentences : dt.allChapters
      )
    : undefined
  const onSecondaryStart = chapter == null ? startQuiz : undefined
  const secondaryButtonDisabled = loading || (chapter == null && scopeSource[quizScope].length === 0)

  // 単語一覧プレビュー表示条件:
  //   - 章画面のみ (デッキ画面では表示しない)
  //   - native では非表示、Web のみ (SEO のため章単位で HTML に含める)
  //   - SSR / 初期 client render は Web 扱い (isNative=false) なので Web と同じ HTML が
  //     出る。Capacitor 上では mount 後の useEffect で isNative=true に切り替わり畳む。
  //   - 瞬間英作文は答えが見えてしまうので出さない
  const showWordPreview = chapter != null && !isNative && !isSpeaking

  return (
    <>
      {showSignupModal && <SignupRequiredModal onClose={() => setShowSignupModal(false)} />}
      {showUpgradeModal && <UpgradeModal onClose={() => setShowUpgradeModal(false)} reason="upgrade" />}
      {paywallVariant && <NativePaywall variant={paywallVariant} onClose={() => setPaywallVariant(null)} />}

      <PageHeader
        items={breadcrumbItems}
        showSearch={false}
        title={
          chapter != null
            ? `${deckHeaderTitle(deck.name, deck.label)} / ${chapterLabel(chapter)}`
            : deckHeaderTitle(deck.name, deck.label)
        }
      />

      <QuizProgressPanel
        compact={isNative}
        afterSettings={
          // 章一覧はデッキ画面のみ。章画面では非表示 (他の章を選ぶ導線はここでは出さない)。
          chapter == null && chapters.length > 0 ? (
            <>
              {recentSentences.length > 0 && (
                <CardShell>
                  <ChapterListItem
                    label={dt.recentSentences(recentSentences.length)}
                    mastered={recentSentences.filter(e => wordStatus.get(e.word) === 'mastered').length}
                    total={recentSentences.length}
                    onClick={() => startQuizWith(recentSentences)}
                  />
                </CardShell>
              )}
              <CardShell>
                <div className="flex flex-col divide-y divide-line">
                  {chapters.map(ch => (
                    <ChapterListItem
                      key={ch.no}
                      chapterNo={ch.no}
                      label={chapterLabel(ch.no)}
                      mastered={ch.mastered}
                      total={ch.total}
                      locked={ch.locked}
                      onClick={() => handleChapterTap(ch.no)}
                    />
                  ))}
                </div>
              </CardShell>
              {/* 2 段 CTA (secondary + primary) で最後の章が隠れないように、
                  一覧の下に追加余白を確保する。QuizProgressPanel 側の spacer は
                  fixed 帯ぶんだけ。ここではさらに少し積んで、スクロールで最後の
                  章まで確実に見えるようにする。 */}
              <div aria-hidden className="md:hidden h-4" />
            </>
          ) : null
        }
        mastered={masteredCount}
        review={reviewCount}
        hard={hardCount}
        unseen={unseenCount}
        scopeItems={[
          { key: 'all', count: availableCount },
          { key: 'unseen', count: unseenWords.length },
          { key: 'review', count: reviewWords.length },
          { key: 'hard', count: hardWords.length },
        ]}
        selectedScope={quizScope}
        onScopeChange={setQuizScope}
        buttonLabel={buttonLabel}
        buttonDisabled={buttonDisabled}
        onStart={onStart}
        secondaryButtonLabel={secondaryButtonLabel}
        secondaryButtonDisabled={secondaryButtonDisabled}
        onSecondaryStart={onSecondaryStart}
        settings={!isLocked && !loading ? {
          defaultMode: quizDefaultMode,
          onDefaultModeChange: isSpeaking ? undefined : (v) => { setQuizDefaultMode(v); if (userId) saveQuizSettings(userId, { defaultMode: v }) },
          questionCount: quizCount,
          onQuestionCountChange: (v) => { setQuizCount(v); if (userId) saveQuizSettings(userId, { questionCount: v }) },
          questionCountMax: Math.max(5, Math.min(100, scopeSource[quizScope].length)),
          questionCountMin: 5,
          autoPlayAudio: quizAutoAudio,
          onAutoPlayAudioChange: (v) => { setQuizAutoAudio(v); if (userId) saveQuizSettings(userId, { autoPlayAudio: v }) },
          autoPlayHeadword: quizAutoHeadword,
          onAutoPlayHeadwordChange: isSpeaking ? undefined : (v) => { setQuizAutoHeadword(v); if (userId) saveQuizSettings(userId, { autoPlayHeadword: v }) },
        } : undefined}
      />

      {/* 章一覧は QuizProgressPanel の afterSettings slot に差し込んでいる (CTA spacer より前に置くため) */}

      {/* ── SSR-only internal links for crawlers ──
          フレーズエントリ (phrase_card_id set) は /word/[word] に個別ページが無いので出さない。 */}
      {chapter == null && !isSpeaking && entries.length > 0 && (
        <nav aria-hidden="true" className="sr-only">
          <ul>
            {entries.filter(e => !e.phrase_card_id).map((entry) => (
              <li key={`ssr-${entry.word}`}>
                <a href={`/word/${encodeURIComponent(entry.word)}`} tabIndex={-1}>
                  {entry.word}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {/* 章画面: 単語 / フレーズ一覧プレビュー (Web のみ、SEO のため) */}
      {showWordPreview && availableEntries.length > 0 && (
        <section>
          <div className="flex flex-col gap-3">
            {availableEntries.slice(0, visibleCount).map((entry) => {
              // フレーズエントリは phrase_cards の中身で PhraseCard を描く
              // (Oxford / 辞書検索経路には触れない)。
              if (entry.phrase_card_id) {
                return (
                  <PhraseCard
                    key={entry.phrase_card_id}
                    card={{
                      id: entry.phrase_card_id,
                      phrase: entry.word,
                      meaning_ja: entry.phrase_meaning_ja ?? null,
                      meaning_en: entry.phrase_meaning_en ?? null,
                      example_en: entry.phrase_example_en ?? null,
                      example_ja: entry.phrase_example_ja ?? null,
                      example_en_highlight: entry.phrase_example_en_highlight ?? null,
                      example_ja_highlight: entry.phrase_example_ja_highlight ?? null,
                      type: entry.phrase_type ?? null,
                      register: null,
                      locale: entry.phrase_locale ?? null,
                      senses: null,
                    }}
                    isSaved={savedPhraseIds.has(entry.phrase_card_id)}
                    onSave={() => handleToggleSave(entry)}
                    displayLocale={displayLocale}
                    illustrationSrc={phraseIllustrationSrc(entry.phrase_card_id)}
                  />
                )
              }
              const d = entry.dictionary
              const pronunciation = buildPronunciation(d)
              const senses = buildSenses(d, displayLocale)
              const inflections: string[] = d?.inflections ?? []
              const allSenses = Object.values(senses).flat()
              const firstSenseId = allSenses[0]?.senseId ?? null
              const pinnedSenseId = entry.pinned_sense_id ?? firstSenseId
              return (
                <a
                  key={entry.word}
                  href={`/word/${encodeURIComponent(entry.word)}`}
                  data-no-progress
                  onClick={(e) => {
                    if (e.defaultPrevented) return
                    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
                    e.preventDefault()
                    openWord(entry)
                  }}
                  className="cursor-pointer block no-underline text-inherit"
                >
                  <EntryCard
                    headword={entry.word}
                    pronunciation={pronunciation}
                    usSpelling={d?.usSpelling}
                    etymology=""
                    senses={senses}
                    inflections={inflections}
                    grammarTags={{}}
                    isBookmarked={savedWords.has(entry.word)}
                    onSave={(e) => { e?.preventDefault(); e?.stopPropagation(); handleToggleSave(entry) }}
                    pinnedSenseId={pinnedSenseId}
                    displayLocale={displayLocale}
                    compact
                  />
                </a>
              )
            })}
          </div>
          {availableEntries.length > visibleCount && (
            <div className="mx-auto max-w-[600px] md:px-4 mt-4 mb-6">
              <Button
                onClick={() => setVisibleCount((n) => n + LOAD_MORE_STEP)}
                variant="secondary"
                fullWidth
              >
                もっと見る（+{Math.min(LOAD_MORE_STEP, availableEntries.length - visibleCount)}）
              </Button>
            </div>
          )}
        </section>
      )}

      {selectedEntry && (
        <WordDetailModal
          word={selectedEntry.word}
          dictionary={selectedEntry.dictionary}
          initialPinnedSenseId={selectedEntry.pinned_sense_id}
          displayLocale={displayLocale}
          onClose={() => setSelectedEntry(null)}
          deckId={deck.id}
        />
      )}
    </>
  )
}
