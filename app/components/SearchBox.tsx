'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useProgressRouter } from '@/lib/navigationProgress'
import { HiSearch } from 'react-icons/hi'
import { supabase } from '@/lib/supabaseClient'
import { displayPhrase } from '@/lib/phraseDisplay'
import { PHRASES_PUBLIC } from '@/lib/featureFlags'
import { sanitizeSearchQuery, MAX_QUERY_LENGTH } from '@/lib/queryGuard'

type Suggestion = { label: string; type: 'word' | 'phrase' }

export type SearchBoxProps = {
  value: string
  onChange: (v: string) => void
  onSubmit: (e: React.FormEvent) => void
  isSearching: boolean
  searchError: boolean
  inputRef?: React.RefObject<HTMLInputElement>
  inputClassName?: string
  wrapperClassName?: string
  /**
   * サジェストがタップされたときに親に委譲するコールバック。
   * MobileSearchOverlay など「遷移完了までモーダルを閉じない」制御をしたい親が指定する。
   * 未指定なら SearchBox が自前で router.replace/push する (Header desktop など)。
   */
  onSelectSuggestion?: (label: string) => void
}

export default function SearchBox({
  value,
  onChange,
  onSubmit,
  isSearching,
  searchError,
  inputRef,
  inputClassName,
  wrapperClassName,
  onSelectSuggestion,
}: SearchBoxProps) {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const router = useProgressRouter()
  const pathname = usePathname()
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)

  const fetchSuggestions = useCallback(async (q: string) => {
    if (q.length < 2) { setSuggestions([]); return }
    const [wordsRes, phrasesRes] = await Promise.all([
      // DB に _ / - / space 混在の compound word 汚染が残っているので少し多めに取って dedup
      supabase.from('words').select('word').ilike('word', `${q}%`).limit(12),
      PHRASES_PUBLIC
        ? supabase.from('phrase_cards').select('phrase').ilike('phrase', `${q}%`).not('meaning_ja', 'is', null).is('skip_reason', null).limit(4)
        : Promise.resolve({ data: [] as { phrase: string }[] }),
    ])
    // dedup key: 小文字化して _ を space に正規化 (take over / take_over を同一視)。
    // hyphen (take-off) は別の語彙 (compound noun) として残す。
    const dedupKey = (s: string) => s.toLowerCase().replace(/_/g, ' ')
    const seen = new Set<string>()
    const wordItems: Suggestion[] = []
    for (const r of (wordsRes.data ?? [])) {
      const key = dedupKey(r.word)
      if (seen.has(key)) continue
      seen.add(key)
      // 表示は space 版に寄せる (URL 変換の副産物である _ を UI に出さない)
      wordItems.push({ label: r.word.replace(/_/g, ' '), type: 'word' })
    }
    const phraseItems: Suggestion[] = (phrasesRes.data ?? []).map(r => ({ label: r.phrase, type: 'phrase' }))
    setSuggestions([...wordItems.slice(0, 4), ...phraseItems].slice(0, 6))
  }, [])

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => fetchSuggestions(value.trim()), 250)
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current) }
  }, [value, fetchSuggestions])

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setShowSuggestions(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  // pointerdown と click が両方発火するケースの重複遷移を防ぐ
  const navigatingRef = useRef(false)
  const navigate = (label: string) => {
    if (navigatingRef.current) return
    navigatingRef.current = true
    // 少し遅らせて解除 (次のサジェスト選択に備える)
    setTimeout(() => { navigatingRef.current = false }, 1000)
    setShowSuggestions(false)
    setSuggestions([])
    // 入力欄の value をタップしたサジェスト文言に揃える。
    // 遷移中に入力欄が "je" のままだと「jeopardy を選んだのに je で検索が走ってる」ように見える。
    onChange(label)
    // 親から onSelectSuggestion が渡っていれば委譲 (親側で遷移完了までモーダル維持)。
    if (onSelectSuggestion) {
      onSelectSuggestion(label)
      return
    }
    // 単語ページ上での検索は履歴を積まずに replace (連続検索の戻る先を dashboard に)。
    // /word/[word] は ISR なので、直前に /resolve で詰めた辞書が 404 cache に化けないよう
    // そのパスだけ revalidate してから遷移する。失敗は無視 (最長 24h で自然に治る)。
    const url = `/word/${label.replace(/\s+/g, '_')}`
    fetch('/api/revalidate-word', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ word: label }),
    }).catch(() => {}).finally(() => {
      if (pathname.startsWith('/word/')) {
        router.replace(url)
      } else {
        router.push(url)
      }
    })
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showSuggestions || suggestions.length === 0) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setActiveIndex(i => Math.min(i + 1, suggestions.length - 1)) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActiveIndex(i => Math.max(i - 1, -1)) }
    if (e.key === 'Enter' && activeIndex >= 0) { e.preventDefault(); navigate(suggestions[activeIndex].label) }
    if (e.key === 'Escape') { setShowSuggestions(false) }
  }

  return (
    <div ref={wrapperRef} className={`relative ${wrapperClassName ?? ''}`}>
      <form onSubmit={onSubmit}>
        <div className={`flex items-center gap-2 ${wrapperClassName?.includes('h-12') ? 'h-12' : 'h-8'} bg-white border rounded-full pl-4 pr-2 ${searchError ? 'border-red-400' : 'border-line'}`}>
          <input
            ref={inputRef}
            type="search"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            maxLength={MAX_QUERY_LENGTH}
            spellCheck={false}
            value={value}
            onChange={e => {
              // 記号やカナ・漢字・数字などを入力段階で除去 (フォーム経由で /resolve に流れないように)
              onChange(sanitizeSearchQuery(e.target.value))
              setShowSuggestions(true)
              setActiveIndex(-1)
            }}
            onFocus={() => setShowSuggestions(true)}
            onKeyDown={handleKeyDown}
            placeholder="Search a word or phrase..."
            disabled={isSearching}
            className={`flex-1 min-w-0 bg-transparent outline-none disabled:opacity-50 ${inputClassName ?? 'text-sm text-black'}`}
          />
          {isSearching ? (
            <svg className="size-5 animate-spin text-muted shrink-0" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
          ) : (
            <HiSearch className="size-5 text-muted shrink-0" />
          )}
        </div>
        {/* iOS Safari / Capacitor WebView は「submit 可能な button が form 内に居ないと
            キーボードの Search/Go ボタンで submit が発火しない」ケースがある。
            見せない submit を 1 個だけ置いて確実に submit 経路を確保する。 */}
        <button type="submit" aria-hidden="true" tabIndex={-1} className="hidden" />
      </form>

      {showSuggestions && suggestions.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-line rounded-xl shadow-lg z-50 overflow-hidden">
          {suggestions.map((s, i) => (
            <button
              key={s.label}
              type="button"
              // iOS Capacitor WebView 対策:
              // - onPointerDown を primary handler にして、tap 開始で即 navigate。onClick / onMouseDown だと
              //   input blur → 300ms delay → その間に他イベントが割り込みタップが迷子になるケースがあった。
              // - preventDefault で input の blur を抑止し、ここで直接遷移する。
              // - onClick も残しておく (desktop / keyboard 経由の click event 用)。
              // - touch-manipulation で 300ms double-tap zoom 待ちを排除。
              onPointerDown={e => { e.preventDefault(); navigate(s.label) }}
              onClick={() => navigate(s.label)}
              style={{ touchAction: 'manipulation' }}
              className={`w-full text-left px-4 py-4 text-sm flex items-center gap-2 hover:bg-primary-subtle transition-colors ${i === activeIndex ? 'bg-gray-50' : ''}`}
            >
              <span className="text-gray-900">{s.type === 'phrase' ? displayPhrase(s.label) : s.label}</span>
              {s.type === 'phrase' && (
                <span className="text-[11px] text-muted border border-line rounded px-1.5 py-0.5 shrink-0">phrase</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
