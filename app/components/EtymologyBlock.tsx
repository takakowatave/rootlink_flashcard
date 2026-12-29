'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useProgressRouter } from '@/lib/navigationProgress'
import { MdRemoveCircle, MdAddCircle } from 'react-icons/md'
import { supabase } from '@/lib/supabaseClient'
import { readLocalizedEtymologyJa, isRedundantEtymologyDescription } from '@/lib/etymologyDisplay'
import { useWordDetail } from '@/lib/wordDetailStack'
import { resolveWord } from '@/lib/resolveClient'
import { emitQuotaExceeded } from '@/lib/quotaExceeded'
import type { EtymologyData, EtymologyPart, LocalizedEtymologyJa } from '@/types/Etymology'
import type { DisplayLocale } from '@/types/DisplayLocale'
import type { RewrittenPayload } from '@/types/Dictionary'

export { readLocalizedEtymologyJa }

// 「from amazing」「amazing から来ています」等、実質意味のないテンプレ文を弾く。
// 家族の非壊れ description で置き換えたいケースを判定する。
function isBrokenDescription(desc: string | undefined | null, word: string): boolean {
  if (!desc) return true
  const trimmed = desc.trim()
  if (!trimmed) return true
  if (isRedundantEtymologyDescription(trimmed)) return true
  const lower = trimmed.toLowerCase()
  const w = word.toLowerCase()
  // 英語テンプレ: "from amazing" / "from amazing." のみで終わる
  if (/^from\s+\S+[.!?]?$/i.test(trimmed)) return true
  // 単語名で始まり短い日本語 (「X に由来」「X が語源」等)
  if (lower.startsWith(w) && trimmed.length < 40) return true
  if (trimmed.length < 20) return true
  return false
}

// 語根の英語の意味 ("circle, ring") を照合用トークンに分解する。
const MEANING_STOPWORDS = new Set(['the', 'and', 'for', 'with', 'from', 'into', 'that', 'something', 'someone', 'one'])
function meaningTokens(meaning: string | undefined | null): string[] {
  if (!meaning) return []
  return meaning
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter(t => t.length >= 3 && !MEANING_STOPWORDS.has(t))
}

type Props = {
  headword: string
  etymologyData?: EtymologyData | null
  localizedEtymologyJa?: LocalizedEtymologyJa | null
  etymology?: string
  displayLocale?: DisplayLocale
  /** TutorialOverlay が拾うマーカー。ページ内で二重に描かれるケース (Quiz など) では false にする */
  withTutorialAttr?: boolean
  /**
   * 語源ツリーの仲間の単語を SSR で先に渡す (part_text 小文字 → 単語)。
   * 渡された語根はクライアントで引き直さない。/word/[word] だけが渡す。
   */
  initialRelatedWords?: Record<string, string[]>
  /**
   * <a href="/word/..."> にしてよい語 (dictionary_cache あり)。
   * クローラーが単語ページ同士を辿れるようにするため。ここに無い語は従来どおり button。
   */
  linkableWords?: string[]
}

export default function EtymologyBlock({
  headword,
  etymologyData,
  localizedEtymologyJa,
  etymology = '',
  displayLocale = 'en',
  withTutorialAttr = true,
  initialRelatedWords,
  linkableWords,
}: Props) {
  const ownParts = useMemo(
    () => etymologyData?.structure.type === 'parts'
      ? etymologyData.structure.parts.filter(p => p.text || p.meaning)
      : [],
    [etymologyData],
  )

  const router = useProgressRouter()
  const wordDetail = useWordDetail()
  const [navigatingWord, setNavigatingWord] = useState<string | null>(null)
  const [partWordMap, setPartWordMap] = useState<Record<string, string[]>>(() => initialRelatedWords ?? {})
  // SSR で受け取った語根はクライアントで引き直さない (表示が入れ替わらないように)
  const ssrPartKeys = useRef<Set<string>>(new Set(Object.keys(initialRelatedWords ?? {})))
  const linkableSet = useMemo(
    () => new Set((linkableWords ?? []).map(w => w.toLowerCase())),
    [linkableWords],
  )
  // 関連語チップ横に出すグロス。JA/EN 両方をキャッシュしておいて displayLocale で切り替える。
  // 以前は wordMeaningJa 一本だったため、EN モードでも日本語訳が出てしまっていた (Bug: EN 表示で
  // unwilling → 「嫌がる」、willing → 「喜んで〜する」が残る)。
  const [wordMeaning, setWordMeaning] = useState<Record<string, { ja?: string; en?: string }>>({})
  const [inheritedParts, setInheritedParts] = useState<EtymologyPart[]>([])
  const [inheritedDescription, setInheritedDescription] = useState<{ en: string; ja: string } | null>(null)
  const [expandedParts, setExpandedParts] = useState<boolean[]>([])

  // type: 'origin' の単語は wordFamily の他語から parts を継承する。
  // 継承元は「parts に同族語が含まれていないもの」に限定する
  // (継承元の分解が同族語を部品として含んでいると根本まで辿れないため)。
  // description は type に関係なく、自分の説明文が壊れている ("from ethical" 等の
  // 自己参照テンプレ) ときだけ同族語から借りる。parts 型の旧データ 7,384 件対策。
  const ownDescEn = etymology
  const ownDescJa = localizedEtymologyJa?.description ?? null
  useEffect(() => {
    const needsParts = etymologyData?.structure.type === 'origin'
    const needsDesc = Boolean(etymologyData) && (
      isBrokenDescription(ownDescEn, headword) || isBrokenDescription(ownDescJa, headword)
    )
    if (!etymologyData || (!needsParts && !needsDesc)) {
      setInheritedParts([])
      setInheritedDescription(null)
      return
    }
    const family = (etymologyData.wordFamily ?? [])
      .map(w => w.toLowerCase())
      .filter(w => w && w !== headword.toLowerCase())
    const familySet = new Set(family)
    // 同族語が全部壊れている語 (recycle → recycling / recycled ...) 向けに、
    // 自分の語根 (cycle) の語からも由来文を借りる。ただし語根の意味 (circle) が
    // 借用先の英語由来文に含まれるときだけ採用する (export の port=運ぶ に
    // 港の port の由来文を出す、のような同綴異語の誤りを防ぐ)。
    const rootCandidates = needsDesc && etymologyData.structure.type === 'parts'
      ? etymologyData.structure.parts
          .filter(p => p.partType === 'root')
          .map(p => ({
            word: (p.text ?? '').toLowerCase(),
            tokens: meaningTokens(p.meaning),
          }))
          .filter(r =>
            /^[a-z]{3,}$/.test(r.word) &&
            r.word !== headword.toLowerCase() &&
            !familySet.has(r.word) &&
            r.tokens.length > 0,
          )
      : []
    const lookupWords = [...family, ...rootCandidates.map(r => r.word)]
    if (lookupWords.length === 0) {
      setInheritedParts([])
      setInheritedDescription(null)
      return
    }
    let cancelled = false
    // 単語切替時に前の単語の継承結果が残らないよう先にリセット
    setInheritedParts([])
    setInheritedDescription(null)
    ;(async () => {
      const { data: wordRows } = await supabase
        .from('words')
        .select('id, word')
        .in('word', lookupWords)
        .limit(lookupWords.length)
      const rows = (wordRows ?? []) as { id: string; word: string }[]
      if (rows.length === 0) return
      const idToWord = new Map(rows.map(r => [r.id, r.word.toLowerCase()]))
      const ids = rows.map(r => r.id)
      const { data: cacheRows } = await supabase
        .from('dictionary_cache')
        .select('word_id, payload')
        .in('word_id', ids)
        .limit(ids.length)
      const partsCandidates: { word: string; parts: EtymologyPart[] }[] = []
      const descCandidates: { word: string; en: string; ja: string }[] = []
      const rootDescCandidates: { word: string; en: string; ja: string }[] = []
      for (const c of (cacheRows ?? []) as { word_id: string; payload: RewrittenPayload }[]) {
        const w = idToWord.get(c.word_id)
        if (!w) continue
        if (!familySet.has(w)) {
          const root = rootCandidates.find(r => r.word === w)
          if (!root) continue
          const enRaw = c.payload?.etymology?.trim() ?? ''
          const jaRaw = c.payload?.locales?.ja?.etymology?.description?.trim() ?? ''
          if (!enRaw || isBrokenDescription(enRaw, w)) continue
          const enLower = enRaw.toLowerCase()
          if (!root.tokens.some(t => enLower.includes(t))) continue
          const jaOk = jaRaw && !isBrokenDescription(jaRaw, w) ? jaRaw : ''
          rootDescCandidates.push({ word: w, en: enRaw, ja: jaOk })
          continue
        }
        const structure = c.payload?.etymologyData?.structure
        if (structure && structure.type === 'parts') {
          const parts = structure.parts.filter(p => p.text || p.meaning)
          if (parts.length > 0) {
            const containsFamilyMember = parts.some(p => familySet.has(p.text.toLowerCase()))
            if (!containsFamilyMember) partsCandidates.push({ word: w, parts })
          }
        }
        const enRaw = c.payload?.etymology?.trim() ?? ''
        const jaRaw = c.payload?.locales?.ja?.etymology?.description?.trim() ?? ''
        const enOk = enRaw && !isBrokenDescription(enRaw, w) ? enRaw : ''
        const jaOk = jaRaw && !isBrokenDescription(jaRaw, w) ? jaRaw : ''
        if (enOk || jaOk) descCandidates.push({ word: w, en: enOk, ja: jaOk })
      }
      if (cancelled) return
      if (needsParts && partsCandidates.length > 0) {
        const preferred = family.map(f => partsCandidates.find(c => c.word === f)).find(Boolean)
        setInheritedParts((preferred ?? partsCandidates[0])!.parts)
      }
      if (descCandidates.length > 0) {
        const preferred = family.map(f => descCandidates.find(c => c.word === f)).find(Boolean)
        const chosen = preferred ?? descCandidates[0]
        setInheritedDescription({ en: chosen.en, ja: chosen.ja })
      } else if (rootDescCandidates.length > 0) {
        const preferred = rootCandidates.map(r => rootDescCandidates.find(c => c.word === r.word)).find(Boolean)
        const chosen = preferred ?? rootDescCandidates[0]
        setInheritedDescription({ en: chosen.en, ja: chosen.ja })
      }
    })()
    return () => { cancelled = true }
  }, [etymologyData, headword, ownDescEn, ownDescJa])

  const parts = ownParts.length > 0 ? ownParts : inheritedParts
  useEffect(() => { setExpandedParts(parts.map(() => false)) }, [parts])

  useEffect(() => {
    if (parts.length === 0) return
    parts.forEach(part => {
      if (!part?.text) return
      const partText = part.text.toLowerCase()
      if (ssrPartKeys.current.has(partText)) return
      const meaningJa = part.meaningJa?.trim() ?? null
      const meaningEn = part.meaning?.trim() ?? null
      // 意味が空のパーツは絞りようがないのでスペル一致のみ（従来通り）
      let query = supabase
        .from('etymology_part_words')
        .select('word, meaning_en, meaning_ja')
        .eq('part_text', partText)
        .neq('word', headword.toLowerCase())
        .limit(24)
      if (meaningJa) {
        query = query.eq('meaning_ja', meaningJa)
      } else if (meaningEn) {
        query = query.eq('meaning_en', meaningEn)
      }
      query.then(({ data }) => {
        if (data && data.length > 0) {
          setPartWordMap(prev => ({ ...prev, [partText]: data.map(d => d.word).slice(0, 8) }))
        }
      })
    })
  }, [parts, headword])

  // 関連語チップ横に出すグロスを dictionary_cache から取得 (JA/EN 両方)
  useEffect(() => {
    const allWords = new Set<string>()
    Object.values(partWordMap).forEach(list => list.forEach(w => allWords.add(w)))
    const missing = Array.from(allWords).filter(w => !(w in wordMeaning))
    if (missing.length === 0) return
    let cancelled = false
    ;(async () => {
      const { data: wordRows } = await supabase
        .from('words')
        .select('id, word')
        .in('word', missing)
        .limit(missing.length)
      const rows = (wordRows ?? []) as { id: string; word: string }[]
      if (rows.length === 0) return
      const idToWord = new Map(rows.map(r => [r.id, r.word.toLowerCase()]))
      const ids = rows.map(r => r.id)
      const { data: cacheRows } = await supabase
        .from('dictionary_cache')
        .select('word_id, payload')
        .in('word_id', ids)
        .limit(ids.length)
      const next: Record<string, { ja?: string; en?: string }> = {}
      for (const c of (cacheRows ?? []) as { word_id: string; payload: RewrittenPayload }[]) {
        const w = idToWord.get(c.word_id)
        if (!w) continue
        const firstGroup = c.payload?.senseGroups?.[0]
        const senseId = firstGroup?.senses?.[0]?.senseId ?? ''
        const ja = c.payload?.locales?.ja?.senses?.[senseId]?.meaning?.trim() || ''
        const en = firstGroup?.senses?.[0]?.definition?.trim() || ''
        if (ja || en) {
          next[w] = {
            ja: ja || undefined,
            en: en || undefined,
          }
        }
      }
      if (!cancelled && Object.keys(next).length > 0) {
        setWordMeaning(prev => ({ ...prev, ...next }))
      }
    })()
    return () => { cancelled = true }
  }, [partWordMap, wordMeaning])

  const hasParts = parts.length > 0

  const ownEtymologyDescription = displayLocale === 'ja'
    ? localizedEtymologyJa?.description ?? etymology
    : etymology

  const inheritedForLocale = displayLocale === 'ja'
    ? inheritedDescription?.ja ?? ''
    : inheritedDescription?.en ?? ''

  const displayedEtymologyDescription =
    isBrokenDescription(ownEtymologyDescription, headword) && inheritedForLocale
      ? inheritedForLocale
      : ownEtymologyDescription

  const hasEtymologyText = Boolean(
    displayedEtymologyDescription?.trim() &&
    !isRedundantEtymologyDescription(displayedEtymologyDescription),
  )

  if (!hasParts && !hasEtymologyText) return null

  return (
    <div
      {...(withTutorialAttr ? { 'data-tutorial': 'etymology-tree' } : {})}
      className="mt-2 bg-primary-subtle rounded-sm px-2 py-2 flex flex-col gap-[16px] overflow-x-hidden"
    >
      {/* Root panels — side-by-side */}
      <div className="flex flex-wrap gap-2 items-start w-full overflow-x-hidden">
        {parts.map((part, idx) => {
          const gloss = displayLocale === 'ja'
            ? (part.meaningJa ?? part.meaning ?? '')
            : (part.meaning ?? part.meaningJa ?? '')

          const filteredWords = (partWordMap[part.text.toLowerCase()] ?? []).slice(0, 6)

          return (
            <div
              key={idx}
              className={`bg-primary-light rounded-lg min-w-0 flex flex-col gap-2 basis-full max-w-full md:basis-[calc(50%-4px)] md:max-w-[calc(50%-4px)] ${filteredWords.length > 0 ? 'p-2' : 'px-3.5 py-2'}`}
            >
              {/* Badge + gloss */}
              <div className="flex items-start gap-2">
                <div className="flex h-[28px] items-center shrink-0">
                  {filteredWords.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setExpandedParts(prev => prev.map((v, i) => i === idx ? !v : v))}
                      className="bg-white border-2 border-primary-mid rounded-[24px] pl-[4px] pr-[12px] py-[4px] flex items-center gap-[4px]"
                    >
                      {expandedParts[idx]
                        ? <MdRemoveCircle className="size-5 text-primary-hover" />
                        : <MdAddCircle    className="size-5 text-primary-hover" />
                      }
                      <span className="text-base font-medium text-primary-hover leading-4">{part.text}</span>
                    </button>
                  ) : (
                    <div className="bg-white border-2 border-primary-mid rounded-[24px] px-[12px] py-[4px]">
                      <span className="text-base font-medium text-primary-hover leading-4">{part.text}</span>
                    </div>
                  )}
                </div>
                <span className="text-sm font-medium text-primary-hover leading-[28px]">{gloss}</span>
              </div>

              {/* 閉じている間も、リンクできる仲間の単語は HTML に置いておく (クローラー用。見た目は変えない) */}
              {!expandedParts[idx] && filteredWords.some(w => linkableSet.has(w.toLowerCase())) && (
                <ul hidden>
                  {filteredWords.filter(w => linkableSet.has(w.toLowerCase())).map(w => (
                    <li key={w}><a href={`/word/${encodeURIComponent(w)}`}>{w}</a></li>
                  ))}
                </ul>
              )}

              {/* Related words tree */}
              {expandedParts[idx] && filteredWords.length > 0 && (() => {
                const ITEM_H = 36
                const TX = 5
                const R = 10
                const lastMidY = (filteredWords.length - 1) * ITEM_H + ITEM_H / 2
                const trunkEnd = lastMidY - R
                return (
                  <div className="relative ml-1 overflow-x-hidden" style={{ paddingLeft: 40 }}>
                    <svg
                      className="absolute left-0 top-0 pointer-events-none overflow-visible"
                      width={36}
                      height={filteredWords.length * ITEM_H}
                      fill="none"
                    >
                      <path
                        d={`M ${TX},0 L ${TX},${trunkEnd}`}
                        stroke="#009689"
                        strokeWidth="2"
                        strokeLinecap="round"
                        pathLength="1"
                        strokeDasharray="1"
                        strokeDashoffset="1"
                        style={{ animation: 'draw-path 0.4s ease forwards' }}
                      />
                      {filteredWords.map((_, wi) => {
                        const midY = wi * ITEM_H + ITEM_H / 2
                        return (
                          <path
                            key={wi}
                            d={`M ${TX},${midY - R} C ${TX},${midY} ${TX + R},${midY} ${TX + R + 2},${midY} L 34,${midY}`}
                            stroke="#009689"
                            strokeWidth="2"
                            strokeLinecap="round"
                            fill="none"
                            pathLength="1"
                            strokeDasharray="1"
                            strokeDashoffset="1"
                            style={{ animation: `draw-path 0.35s ease ${0.12 + wi * 0.12}s forwards` }}
                          />
                        )
                      })}
                    </svg>
                    {filteredWords.map((rw, wi) => {
                      const wm = wordMeaning[rw.toLowerCase()]
                      // displayLocale に合わせてグロス言語を選ぶ。
                      // relatedWordMeanings は fetchWordsByEtymologyPart 由来で常に EN 定義。
                      // JA モードで JA 訳が引けなかったら EN 定義を最後の砦にする (無表示より情報がある方が良い)。
                      const meaning =
                        displayLocale === 'ja'
                          ? (wm?.ja || part.relatedWordMeanings?.[rw] || '')
                          : (wm?.en || part.relatedWordMeanings?.[rw] || '')
                      return (
                        <div key={wi} className="flex items-center gap-2 min-w-0" style={{ height: ITEM_H }}>
                          <div className="group/chip relative shrink-0">
                            {(() => {
                              const openRelated = async () => {
                                setNavigatingWord(rw)
                                try {
                                  const result = await resolveWord(rw)
                                  if (result.status === 429 && (result.data as { reason?: string } | null)?.reason === 'QUOTA_EXCEEDED') {
                                    emitQuotaExceeded()
                                    return
                                  }
                                  if (!result.ok) return
                                  const data = result.data as {
                                    ok?: boolean
                                    resolved?: string
                                    dictionary?: unknown
                                    raw?: unknown
                                    redirectTo?: string
                                  } | null
                                  if (!data?.ok) return
                                  if (wordDetail) {
                                    wordDetail.open({
                                      word: typeof data.resolved === 'string' ? data.resolved : rw,
                                      dictionary: data.dictionary ?? data.raw ?? null,
                                      pinned_sense_id: null,
                                    })
                                  } else if (typeof data.redirectTo === 'string') {
                                    router.push(data.redirectTo)
                                  }
                                } finally {
                                  setNavigatingWord(null)
                                }
                              }
                              const chipClass = "bg-primary-subtle px-[8px] py-[4px] rounded-[24px] transition-opacity"
                              const chipInner = (
                                <>
                              {navigatingWord === rw ? (
                                <svg className="size-4 animate-spin text-primary-hover" fill="none" viewBox="0 0 24 24">
                                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                                </svg>
                              ) : (
                                <span className="text-[14px] font-medium text-primary-hover leading-4">{rw}</span>
                              )}
                                </>
                              )
                              if (linkableSet.has(rw.toLowerCase())) {
                                // クローラー向けに本物のリンク。人が押したときは従来どおり詳細を開く。
                                // 修飾キー付き (新しいタブ等) はブラウザに任せる。
                                return (
                                  <a
                                    href={`/word/${encodeURIComponent(rw)}`}
                                    data-no-progress
                                    aria-disabled={navigatingWord !== null}
                                    onClick={(e) => {
                                      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
                                      e.preventDefault()
                                      if (navigatingWord !== null) return
                                      void openRelated()
                                    }}
                                    className={`inline-block ${chipClass} ${navigatingWord !== null ? 'opacity-50' : ''}`}
                                  >
                                    {chipInner}
                                  </a>
                                )
                              }
                              return (
                                <button
                                  type="button"
                                  disabled={navigatingWord !== null}
                                  onClick={() => { void openRelated() }}
                                  className={`${chipClass} disabled:opacity-50`}
                                >
                                  {chipInner}
                                </button>
                              )
                            })()}
                            {/* hover tooltip は desktop 用。SP は tap で sticky になり出っぱなしになるので非表示。 */}
                            <span className="hidden md:block pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-gray-700 px-3 py-2 text-xs text-white opacity-0 shadow-md transition-opacity group-hover/chip:opacity-100">
                              {displayLocale === 'ja' ? 'この単語を検索' : 'Search this word'}
                            </span>
                          </div>
                          {meaning && (
                            <span className="text-[12px] font-medium text-primary-hover leading-4 truncate min-w-0">
                              {meaning}
                            </span>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )
              })()}
            </div>
          )
        })}
      </div>

      {/* Etymology description */}
      {hasEtymologyText && (
        <p className="text-[14px] text-primary-hover leading-[20px]">{displayedEtymologyDescription}</p>
      )}
    </div>
  )
}
