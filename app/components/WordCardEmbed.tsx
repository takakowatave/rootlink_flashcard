'use client'

import { useEffect, useMemo, useState } from 'react'
import { HiBookmark, HiOutlineBookmark, HiSpeakerWave } from 'react-icons/hi2'
import toast from 'react-hot-toast'
import CardShell from '@/components/CardShell'
import EtymologyBlock from '@/components/EtymologyBlock'
import SenseExample from '@/components/SenseExample'
import SignupRequiredModal from '@/components/SignupRequiredModal'
import WordDetailModal from '@/components/WordDetailModal'
import { supabase } from '@/lib/supabaseClient'
import { ensureNativeGuestSession } from '@/lib/ensureNativeGuestSession'
import { toggleSaveStatus } from '@/lib/supabaseApi'
import { useAuthReload } from '@/lib/useAuthReload'
import { useTtsAudio, playAudioAtRate, fetchTtsAudioUrl } from '@/lib/useTtsAudio'
import { sendEvent } from '@/lib/ga'
import { POS_LABEL_JA, POS_LABEL_EN } from '@/lib/pos'
import { useDisplayLocale } from '@/lib/useDisplayLocale'
import { readLocalizedEtymologyJa } from '@/lib/etymologyDisplay'
import type { SavedWordDictionary } from '@/types/Dictionary'
import { pickHeadwordAudio, useHeadwordVariant } from '@/lib/useHeadwordVariant'
import Badge from '@/components/Badge'
import VariantTag from '@/components/VariantTag'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!

type Props = {
  word: string
  dictionary: SavedWordDictionary | null
  senseIndex?: number
}

// senseGroups をフラット化し、1-based の N 番目 sense を返す。
// N 未指定・範囲外は先頭 sense にフォールバック。
type FlatSense = {
  pos: string
  senseId: string
  meaningEn: string
  meaningJa?: string
  exampleEn?: string
  exampleJa?: string
}

function pickSense(
  dictionary: SavedWordDictionary | null,
  senseIndex: number | undefined
): FlatSense | null {
  if (!dictionary) return null
  const groups = Array.isArray(dictionary.senseGroups) ? dictionary.senseGroups : []
  const jaMap = dictionary.locales?.ja?.senses ?? {}
  const flat: FlatSense[] = []
  for (const g of groups) {
    const pos = String(g.partOfSpeech ?? '').toLowerCase()
    if (!pos) continue
    for (const s of g.senses ?? []) {
      const senseId = String(s.senseId ?? '')
      const meaningEn =
        typeof s.definition === 'string'
          ? s.definition
          : String((s.definition as { en?: string } | undefined)?.en ?? '')
      if (!senseId || !meaningEn) continue
      const example =
        typeof s.example === 'string'
          ? { en: s.example, ja: undefined as string | undefined }
          : {
              en: (s.example as { en?: string } | undefined)?.en,
              ja: (s.example as { ja?: string } | undefined)?.ja,
            }
      const jaLocale = jaMap[senseId]
      flat.push({
        pos,
        senseId,
        meaningEn,
        meaningJa: jaLocale?.meaning ?? undefined,
        exampleEn: example.en,
        exampleJa: example.ja ?? jaLocale?.exampleTranslation ?? undefined,
      })
    }
  }
  if (flat.length === 0) return null
  const idx = senseIndex && senseIndex >= 1 && senseIndex <= flat.length ? senseIndex - 1 : 0
  return flat[idx]
}

function posLabel(pos: string, locale: 'ja' | 'en' = 'ja'): string {
  const map = locale === 'en' ? POS_LABEL_EN : POS_LABEL_JA
  return map[pos] ?? pos
}

export default function WordCardEmbed({ word, dictionary, senseIndex }: Props) {
  const locale = useDisplayLocale()
  const L = locale === 'en'
    ? { saveLimit: 'Save limit reached', saved: 'Word saved!', open: 'Open this word page', playAudio: 'Play audio', savedAria: 'Saved', saveAria: 'Save' }
    : { saveLimit: '保存上限に達しました', saved: '単語を保存しました！', open: 'この単語の詳細ページを開く', playAudio: '発音を再生', savedAria: '保存済み', saveAria: '保存' }
  const [userId, setUserId] = useState<string | null>(null)
  const [isSaved, setIsSaved] = useState(false)
  const [showSignupModal, setShowSignupModal] = useState(false)
  // 単語カードタップ時に出す WordDetailModal の開閉状態。
  // ブログ記事を離れずに単語詳細を見せる (遷移するとブラウザ戻るで記事位置へ戻れない)。
  const [showDetailModal, setShowDetailModal] = useState(false)

  // 音声（見出し語）— Oxford の実録音があればそれ、なければ TTS
  const headwordAudioInitial = dictionary?.audio?.audioUrl
    ?? (dictionary?.audio?.audioPath ? `${SUPABASE_URL}/storage/v1/object/public/${dictionary.audio.audioPath}` : null)
  const ukHeadwordAudio = useTtsAudio({
    endpoint: '/audio',
    body: { word },
    initialUrl: headwordAudioInitial,
  })

  const shown = useHeadwordVariant(word, dictionary?.ipa ?? undefined, dictionary?.usSpelling)
  const headwordAudio = pickHeadwordAudio(shown, ukHeadwordAudio)

  const [exampleAudioUrl, setExampleAudioUrl] = useState<string | null>(null)
  const [exampleAudioLoading, setExampleAudioLoading] = useState(false)

  const sense = useMemo(() => pickSense(dictionary, senseIndex), [dictionary, senseIndex])

  const localizedEtymologyJa = useMemo(
    () => readLocalizedEtymologyJa(dictionary ?? {}),
    [dictionary]
  )

  // マウント + SIGNED_IN で isSaved を再取得。SIGNED_OUT でクリア。
  useAuthReload(async (uid, event) => {
    if (event === 'SIGNED_OUT' || !uid) {
      setUserId(null)
      setIsSaved(false)
      return
    }
    setUserId(uid)
    const { data: existingWord } = await supabase
      .from('words')
      .select('id')
      .eq('word', word)
      .maybeSingle()
    if (!existingWord) return
    const { data: saved } = await supabase
      .from('saved_words')
      .select('id')
      .eq('user_id', uid)
      .eq('word_id', existingWord.id)
      .maybeSingle()
    setIsSaved(!!saved)
  })

  const handleBookmark = async () => {
    sendEvent('word_card_save', { word, logged_in: userId ? 'yes' : 'no' })
    if (!userId) {
      const ok = await ensureNativeGuestSession()
      if (!ok) {
        setShowSignupModal(true)
        return
      }
      // ensureNativeGuestSession 後は useAuthReload の SIGNED_IN で userId が追従する。
      // 直後のタップで通常経路に乗る。
      return
    }
    if (!dictionary) return
    const prev = isSaved
    setIsSaved(!prev)
    const result = await toggleSaveStatus({ word, dictionary } as Parameters<typeof toggleSaveStatus>[0])
    if (!result.success) {
      setIsSaved(prev)
      if (result.limitReached) {
        toast.error(L.saveLimit, { position: 'top-center' })
      }
    } else if (!prev) {
      toast.success(L.saved, { position: 'top-center' })
    }
  }

  const handleHeadwordClick = (e: React.MouseEvent) => {
    // 通常クリックはブログを離れずモーダルで開く。
    // Cmd/Ctrl/Shift/中クリックや右クリックは <a href> の通常挙動 (新規タブ・保存) を保持。
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    sendEvent('word_card_open', { word })
    setShowDetailModal(true)
  }

  const playHeadwordAudio = async () => {
    sendEvent('word_card_audio_play', { word, kind: 'headword' })
    await headwordAudio.play()
  }

  const playExampleAudio = async () => {
    if (!sense) return
    sendEvent('word_card_audio_play', { word, kind: 'example' })
    if (exampleAudioUrl) {
      playAudioAtRate(exampleAudioUrl, 1.2)
      return
    }
    setExampleAudioLoading(true)
    const result = await fetchTtsAudioUrl('/audio/word/example', { word, sense_id: sense.senseId })
    if (result.url) {
      const audioUrl = result.url
      setExampleAudioUrl(audioUrl)
      playAudioAtRate(audioUrl, 1.2)
    }
    setExampleAudioLoading(false)
  }

  const headwordHref = `/word/${encodeURIComponent(word)}`

  // 未 cache: プレースホルダ（見出し語のみリンク）
  if (!dictionary) {
    return (
      <div className="not-prose my-6">
        <CardShell>
          <div className="py-2">
            <a
              href={headwordHref}
              data-no-progress
              onClick={handleHeadwordClick}
              className="text-2xl font-semibold text-primary hover:underline"
            >
              {shown.spelling}
            </a>
            <p className="mt-1 text-sm text-muted">
              {L.open}
            </p>
          </div>
        </CardShell>
      </div>
    )
  }

  return (
    <div className="not-prose my-6">
      {showSignupModal && (
        <SignupRequiredModal
          trigger="word_card_bookmark"
          onClose={() => setShowSignupModal(false)}
        />
      )}
      <CardShell>
        {/* ── HEADER: 見出し語（リンク）＋ 音声 ＋ ブックマーク ── */}
        <div className="flex items-center justify-between py-1">
          <div className="flex items-center gap-2.5 min-w-0">
            <a
              href={headwordHref}
              data-no-progress
              onClick={handleHeadwordClick}
              className="text-2xl font-semibold leading-8 text-black hover:underline"
            >
              {shown.spelling}
            </a>
            <button
              type="button"
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); playHeadwordAudio() }}
              disabled={headwordAudio.loading || headwordAudio.unavailable}
              className="shrink-0 disabled:cursor-not-allowed"
              aria-label={L.playAudio}
            >
              <HiSpeakerWave className={`size-6 text-muted ${headwordAudio.loading ? 'animate-pulse' : headwordAudio.unavailable ? 'opacity-30' : ''}`} />
            </button>
          </div>
          <button
            type="button"
            onClick={handleBookmark}
            aria-label={isSaved ? L.savedAria : L.saveAria}
            className="p-2 -mr-2 -mt-1 shrink-0"
          >
            {isSaved
              ? <HiBookmark className="size-6 text-muted" />
              : <HiOutlineBookmark className="size-6 text-primary" />}
          </button>
        </div>

        {/* IPA */}
        {shown.ipa && (
          <div className="flex items-center">
            <span className="inline-flex items-center gap-1.5 text-base font-medium text-muted">
              {shown.isUkFallback && <VariantTag variant="uk" />}
              /{shown.ipa}/
            </span>
          </div>
        )}

        {/* 語根チップ + 語源解説 */}
        <EtymologyBlock
          headword={word}
          etymologyData={dictionary.etymologyData ?? null}
          localizedEtymologyJa={localizedEtymologyJa}
          etymology={typeof dictionary.etymology === 'string' ? dictionary.etymology : ''}
          displayLocale="ja"
          withTutorialAttr={false}
        />

        {/* Sense（1件のみ） */}
        {sense && (
          <div className="mt-2">
            <Badge size="md">
              {posLabel(sense.pos, locale)}
            </Badge>
            <p className="mt-2 text-base font-medium text-black">
              {sense.meaningJa || sense.meaningEn}
            </p>
            {(sense.exampleEn || sense.exampleJa) && (
              <SenseExample
                example={sense.exampleEn}
                translation={sense.exampleJa}
                displayLocale="ja"
                onPlay={playExampleAudio}
                isLoading={exampleAudioLoading}
              />
            )}
          </div>
        )}
      </CardShell>
      {showDetailModal && (
        <WordDetailModal
          word={word}
          dictionary={dictionary}
          displayLocale="ja"
          onClose={() => setShowDetailModal(false)}
        />
      )}
    </div>
  )
}
