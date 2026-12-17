'use client'

// wordページのデータ整形担当
// Oxford / rewritten / normalized の辞書データを画面表示用 shape にそろえて EntryCard に渡す

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { MdIosShare, MdArrowBackIosNew } from 'react-icons/md'
import { HiSearch } from 'react-icons/hi'
import EntryCard from '@/components/EntryCard'
import DeckScrollStrip from '@/components/DeckScrollStrip'
import ReportContentLink from '@/components/ReportContentLink'
import UpgradeModal from '@/components/UpgradeModal'
import NativePaywall from '@/components/NativePaywall'
import { isNativePlatform } from '@/lib/isNativePlatform'
import { decidePaywallVariant, type PaywallVariant } from '@/lib/paywall'
import SignupRequiredModal from '@/components/SignupRequiredModal'
import { ensureNativeGuestSession } from '@/lib/ensureNativeGuestSession'
import ShareMenu from '@/components/ShareMenu'
import { buildShareText } from '@/lib/shareText'
import { shareViaClipboardAndX, prefetchShareImage } from '@/lib/shareToX'
import { toggleSaveStatus, fetchWordlists, updatePinnedSense, fetchWordsByEtymologyPart } from '@/lib/supabaseApi'
import { useAuthReload } from '@/lib/useAuthReload'
import { readLocalizedEtymologyJa } from '@/lib/etymologyDisplay'
import { supabase } from '@/lib/supabaseClient'
import type { LexicalUnit, SimpleLexicalUnit } from '@/types/LexicalUnit'
import type { EtymologyData, EtymologyPart, EtymologyPartType, LocalizedEtymologyJa } from '@/types/Etymology'
import type { DisplayLocale } from '@/types/DisplayLocale'
import { DISPLAY_LOCALE_STORAGE_KEY, DISPLAY_LOCALE_EVENT_NAME } from '@/types/DisplayLocale'
import { detectDisplayLocale } from '@/lib/displayLocale'
import { messages } from '@/lib/i18n/messages'
import type { RewrittenSense, RewrittenSenseGroup, RewrittenPayload, SavedWordDictionary } from '@/types/Dictionary'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!

// 内部で保持する多言語 meaning shape
type LocalizedText = {
  en: string
  ja?: string
}

// 内部で保持する多言語 example shape
type LocalizedExample = {
  en?: string
  ja?: string
}

// 内部の sense shape
type ParsedLocalizedSenseItem = {
  senseId: string
  meaning: LocalizedText
  example?: LocalizedExample
  noteJa?: string
  hidden?: boolean
}

// EntryCard に渡す表示用 sense shape
type DisplaySenseItem = {
  senseId: string
  meaning: string
  example?: string
  exampleTranslation?: string
  note?: string
}

// このコンポーネント内で扱う辞書データ shape
type ParsedDictionary = {
  inflections: string[]
  synonyms: string[]
  antonyms: string[]
  derivatives: string[]
  senses: Record<string, ParsedLocalizedSenseItem[]>
  lexicalUnits: Array<LexicalUnit | SimpleLexicalUnit>
  etymology: string
  etymologyData: EtymologyData | null
  localizedEtymologyJa: LocalizedEtymologyJa | null
}

type OxfordNote = {
  type?: string
  text?: string
}

type OxfordExample = {
  text?: string
}

type OxfordInflection = {
  inflectedForm?: string
}

type OxfordPhrase = {
  text?: string
}

type OxfordSubsense = {
  id?: string
  definitions?: string[]
  shortDefinitions?: string[]
  examples?: OxfordExample[]
  notes?: OxfordNote[]
}

type OxfordSense = {
  id?: string
  definitions?: string[]
  shortDefinitions?: string[]
  examples?: OxfordExample[]
  notes?: OxfordNote[]
  subsenses?: OxfordSubsense[]
}

type OxfordPronunciation = {
  phoneticSpelling?: string
  audioFile?: string
}

type OxfordEntry = {
  notes?: OxfordNote[]
  senses?: OxfordSense[]
  pronunciations?: OxfordPronunciation[]
  etymologies?: string[]
  inflections?: OxfordInflection[]
}

type OxfordLexicalEntry = {
  lexicalCategory?: {
    id?: string
  }
  entries?: OxfordEntry[]
  phrases?: OxfordPhrase[]
}

type OxfordResult = {
  lexicalEntries?: OxfordLexicalEntry[]
}

type OxfordPayload = {
  ipa?: string
  audio?: { audioUrl?: string; audioPath?: string }
  results?: OxfordResult[]
}

type DictionaryInput = OxfordPayload | RewrittenPayload | null | undefined

type WordlistItem = {
  word: string
  saved_id?: string
  pinned_sense_id?: string | null
}

// senseId ごとの grammatical note
type GrammarTagsBySense = Record<string, string[]>

// unknown が object かどうかを判定
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

// rewriteDictionary 後の payload かどうかを判定
function isRewrittenPayload(value: DictionaryInput): value is RewrittenPayload {
  return (
    isRecord(value) &&
    'senseGroups' in value &&
    Array.isArray(value.senseGroups)
  )
}

// Oxford raw payload かどうかを判定
function isOxfordPayload(value: DictionaryInput): value is OxfordPayload {
  return isRecord(value) && 'results' in value
}

// lexical unit として最低限必要な shape を持つか判定
function isLexicalUnitLike(
  value: unknown
): value is LexicalUnit | SimpleLexicalUnit {
  return (
    isRecord(value) &&
    typeof value.lexicalUnitId === 'string' &&
    typeof value.text === 'string'
  )
}

// 語源パーツの種別が有効か判定
function isEtymologyPartType(value: unknown): value is EtymologyPartType {
  return (
    value === 'prefix' ||
    value === 'root' ||
    value === 'suffix' ||
    value === 'unknown'
  )
}

// string 配列を安全に読む
function readStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []

  return value.filter(
    (item): item is string => typeof item === 'string' && item.length > 0
  )
}

// grammatical note を "no object, with adverbial" -> ["no object", "with adverbial"] に分解
function splitGrammarNoteText(text: string): string[] {
  return text
    .split(',')
    .map((part) => part.trim().toLowerCase())
    .filter((part) => part.length > 0)
}

// notes 配列から grammatical note だけを抽出
function readGrammarNoteTexts(notes: OxfordNote[] | undefined): string[] {
  if (!Array.isArray(notes)) return []

  return notes
    .filter(
      (note): note is OxfordNote =>
        note.type === 'grammaticalNote' &&
        typeof note.text === 'string' &&
        note.text.trim().length > 0
    )
    .flatMap((note) => splitGrammarNoteText(note.text ?? ''))
}

// ja 翻訳を { ja } / { translations: { ja } } の両方から拾う
function readJaValue(value: unknown): string | undefined {
  if (!isRecord(value)) return undefined

  if (typeof value.ja === 'string' && value.ja.length > 0) {
    return value.ja
  }

  const translations = isRecord(value.translations) ? value.translations : null

  if (
    translations &&
    typeof translations.ja === 'string' &&
    translations.ja.length > 0
  ) {
    return translations.ja
  }

  return undefined
}

// unknown から語源データを安全に整形
function normalizeEtymologyData(value: unknown): EtymologyData | null {
  if (!isRecord(value)) return null

  // originLanguage は key さえあれば保持する。
  // labelEn / labelJa は片方しかなくても落とさず、ある方で補完する。
  const rawOriginLanguage = isRecord(value.originLanguage)
    ? value.originLanguage
    : null

  const originLanguageKey =
    rawOriginLanguage &&
    typeof rawOriginLanguage.key === 'string' &&
    rawOriginLanguage.key.trim().length > 0
      ? rawOriginLanguage.key.trim()
      : null

  const originLanguageLabelEn =
    rawOriginLanguage &&
    typeof rawOriginLanguage.labelEn === 'string' &&
    rawOriginLanguage.labelEn.trim().length > 0
      ? rawOriginLanguage.labelEn.trim()
      : null

  const originLanguageLabelJa =
    rawOriginLanguage &&
    typeof rawOriginLanguage.labelJa === 'string' &&
    rawOriginLanguage.labelJa.trim().length > 0
      ? rawOriginLanguage.labelJa.trim()
      : null

  const originLanguage =
    originLanguageKey
      ? {
          key: originLanguageKey,
          labelEn:
            originLanguageLabelEn ??
            originLanguageLabelJa ??
            originLanguageKey,
          labelJa:
            originLanguageLabelJa ??
            originLanguageLabelEn ??
            originLanguageKey,
        }
      : null

  const rawEtymology =
    typeof value.rawEtymology === 'string' ? value.rawEtymology : null

  const wordFamily = readStringArray(value.wordFamily)

  if (!isRecord(value.structure) || typeof value.structure.type !== 'string') {
    return null
  }

  if (value.structure.type === 'parts') {
    const parts = Array.isArray(value.structure.parts)
      ? value.structure.parts
          .map((part, index) => {
            if (!isRecord(part) || typeof part.text !== 'string') return null

            return {
              text: part.text,
              partType: isEtymologyPartType(part.partType)
                ? part.partType
                : 'unknown',
              meaning: typeof part.meaning === 'string' ? part.meaning : null,
              meaningJa:
                typeof part.meaningJa === 'string' ? part.meaningJa : null,
              relatedWords: readStringArray(part.relatedWords),
              order: typeof part.order === 'number' ? part.order : index,
            }
          })
          .filter((part): part is NonNullable<typeof part> => part !== null)
      : []

    return {
      originLanguage,
      rawEtymology,
      wordFamily,
      structure: {
        type: 'parts',
        parts,
        hook:
          typeof value.structure.hook === 'string' ? value.structure.hook : null,
      },
    }
  }

  if (value.structure.type === 'origin') {
    return {
      originLanguage,
      rawEtymology,
      wordFamily,
      structure: {
        type: 'origin',
        sourceWord:
          typeof value.structure.sourceWord === 'string'
            ? value.structure.sourceWord
            : null,
        sourceMeaning:
          typeof value.structure.sourceMeaning === 'string'
            ? value.structure.sourceMeaning
            : null,
        hook:
          typeof value.structure.hook === 'string' ? value.structure.hook : null,
      },
    }
  }

  return null
}

// unknown から多言語テキストを安全に読む
function readLocalizedText(value: unknown): LocalizedText {
  if (typeof value === 'string') {
    return { en: value }
  }

  if (!isRecord(value)) {
    return { en: '' }
  }

  return {
    en: typeof value.en === 'string' ? value.en : '',
    ja: readJaValue(value),
  }
}

// unknown から多言語例文を安全に読む
function readLocalizedExample(value: unknown): LocalizedExample | undefined {
  if (typeof value === 'string') {
    return value.trim().length > 0 ? { en: value } : undefined
  }

  if (!isRecord(value)) return undefined

  const translations = isRecord(value.translations) ? value.translations : {}
  const en = typeof value.en === 'string' ? value.en : undefined
  const ja =
    typeof value.ja === 'string'
      ? value.ja
      : typeof translations.ja === 'string'
        ? translations.ja
        : undefined

  if (!en && !ja) return undefined

  return {
    en,
    ja,
  }
}

// locales.ja.senses を senseId で引ける形にする
function readJaLocaleSenseMap(
  value: unknown
): Record<
  string,
  {
    meaning?: string
    exampleTranslation?: string
    note?: string
    hidden?: boolean
  }
> {
  if (!isRecord(value)) return {}

  const locales = isRecord(value.locales) ? value.locales : null
  const jaLocale = locales && isRecord(locales.ja) ? locales.ja : null
  const rawSenses =
    jaLocale && isRecord(jaLocale.senses)
      ? (jaLocale.senses as Record<string, unknown>)
      : {}

  return Object.fromEntries(
    Object.entries(rawSenses).map(([senseId, senseValue]) => {
      const safeSense = isRecord(senseValue) ? senseValue : {}

      return [
        senseId,
        {
          meaning:
            typeof safeSense.meaning === 'string'
              ? safeSense.meaning
              : undefined,
          exampleTranslation:
            typeof safeSense.exampleTranslation === 'string'
              ? safeSense.exampleTranslation
              : undefined,
          note:
            typeof safeSense.note === 'string' && safeSense.note.trim()
              ? safeSense.note
              : undefined,
          hidden: safeSense.hidden === true,
        },
      ]
    })
  )
}

// sense 1件を内部 shape に寄せる
function readParsedSenseItem(value: unknown): ParsedLocalizedSenseItem | null {
  if (!isRecord(value)) return null

  const senseId = typeof value.senseId === 'string' ? value.senseId : ''
  if (!senseId) return null

  const meaningFromMeaning = readLocalizedText(value.meaning)
  const meaningFromDefinition = readLocalizedText(value.definition)

  const meaning =
    meaningFromMeaning.en.length > 0 ? meaningFromMeaning : meaningFromDefinition

  if (!meaning.en) return null

  const exampleFromExample = readLocalizedExample(value.example)
  const exampleFromExampleTranslation = readLocalizedExample(
    value.exampleTranslation
  )

  const example =
    exampleFromExample ?? exampleFromExampleTranslation ?? undefined

  return {
    senseId,
    meaning,
    example,
  }
}

// normalize 済みの辞書 shape を内部の多言語 shape にそろえる
function normalizeParsedDictionary(value: unknown): ParsedDictionary {
  const safeValue = isRecord(value) ? value : {}

  const rawSenses = isRecord(safeValue.senses)
    ? (safeValue.senses as Record<string, unknown>)
    : {}

  const senses = Object.fromEntries(
    Object.entries(rawSenses).map(([pos, items]) => {
      const safeItems = Array.isArray(items)
        ? items
            .map((item) => readParsedSenseItem(item))
            .filter(
              (item): item is ParsedLocalizedSenseItem => item !== null
            )
        : []

      return [String(pos).toLowerCase(), safeItems]
    })
  ) as Record<string, ParsedLocalizedSenseItem[]>

  return {
    inflections: readStringArray(safeValue.inflections),
    synonyms: readStringArray(safeValue.synonyms),
    antonyms: readStringArray(safeValue.antonyms),
    derivatives: readStringArray(safeValue.derivatives),
    senses,
    lexicalUnits: Array.isArray(safeValue.lexicalUnits)
      ? safeValue.lexicalUnits.filter(isLexicalUnitLike)
      : [],
    etymology:
      typeof safeValue.etymology === 'string' ? safeValue.etymology : '',
    etymologyData: normalizeEtymologyData(safeValue.etymologyData),
    localizedEtymologyJa: readLocalizedEtymologyJa(safeValue),
  }
}

// Oxford raw payload を画面用 shape に変換
function toStableId(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
}

function readFirstString(values: unknown): string {
  if (!Array.isArray(values)) return ''

  const first = values.find(
    (item): item is string => typeof item === 'string' && item.trim().length > 0
  )

  return first?.trim() ?? ''
}

function readFirstExampleText(values: unknown): string | undefined {
  if (!Array.isArray(values)) return undefined

  const first = values.find(
    (item): item is OxfordExample =>
      isRecord(item) &&
      typeof item.text === 'string' &&
      item.text.trim().length > 0
  )

  return first?.text?.trim()
}

function parseOxfordPayload(
  dictionary: OxfordPayload,
  word: string
): ParsedDictionary {
  const results = Array.isArray(dictionary.results) ? dictionary.results : []
  const lexicalEntries = results.flatMap((result) => result.lexicalEntries ?? [])

  const senses: Record<string, ParsedLocalizedSenseItem[]> = {}

  lexicalEntries.forEach((lexicalEntry) => {
    const pos = String(lexicalEntry.lexicalCategory?.id ?? '').toLowerCase()
    if (!pos) return

    const items: ParsedLocalizedSenseItem[] = []

    ;(lexicalEntry.entries ?? []).forEach((entry) => {
      ;(entry.senses ?? []).forEach((sense, senseIndex) => {
        const senseId =
          typeof sense.id === 'string' && sense.id.length > 0
            ? sense.id
            : `${toStableId(word)}__${toStableId(pos)}__${senseIndex + 1}`

        const meaning =
          readFirstString(sense.definitions) ||
          readFirstString(sense.shortDefinitions)

        const example = readFirstExampleText(sense.examples)

        if (meaning) {
          items.push({
            senseId,
            meaning: { en: meaning },
            example: example ? { en: example } : undefined,
          })
        }

        ;(sense.subsenses ?? []).forEach((subsense, subsenseIndex) => {
          const subsenseId =
            typeof subsense.id === 'string' && subsense.id.length > 0
              ? subsense.id
              : `${senseId}__sub__${subsenseIndex + 1}`

          const subsenseMeaning =
            readFirstString(subsense.definitions) ||
            readFirstString(subsense.shortDefinitions)

          const subsenseExample = readFirstExampleText(subsense.examples)

          if (!subsenseMeaning) return

          items.push({
            senseId: subsenseId,
            meaning: { en: subsenseMeaning },
            example: subsenseExample ? { en: subsenseExample } : undefined,
          })
        })
      })
    })

    if (items.length > 0) {
      senses[pos] = items
    }
  })

  const inflections = lexicalEntries.flatMap((lexicalEntry) =>
    (lexicalEntry.entries ?? []).flatMap((entry) =>
      (entry.inflections ?? [])
        .map((item) =>
          typeof item.inflectedForm === 'string' ? item.inflectedForm : ''
        )
        .filter((item): item is string => item.length > 0)
    )
  )

  const etymology =
    lexicalEntries
      .flatMap((lexicalEntry) => lexicalEntry.entries ?? [])
      .flatMap((entry) => entry.etymologies ?? [])
      .find(
        (item): item is string => typeof item === 'string' && item.length > 0
      ) ?? ''

  const lexicalUnits: Array<LexicalUnit | SimpleLexicalUnit> = lexicalEntries
    .flatMap((lexicalEntry) => lexicalEntry.phrases ?? [])
    .map((phrase) => {
      const text = typeof phrase.text === 'string' ? phrase.text.trim() : ''

      if (!text) return null

      return {
        lexicalUnitId: toStableId(text),
        text,
      }
    })
    .filter((item): item is SimpleLexicalUnit => item !== null)

  return {
    inflections: [...new Set(inflections)],
    synonyms: [],
    antonyms: [],
    derivatives: [],
    senses,
    lexicalUnits,
    etymology,
    etymologyData: null,
    localizedEtymologyJa: null,
  }
}

export default function WordPageClient({
  word,
  dictionary,
  savedId,
  initialPinnedSenseId,
  correctedFrom,
  initialDisplayLocale,
  noCard,
  relatedPosts,
  rootPosts,
  initialExistingDerivatives,
  containingDecks,
  initialEtymologyRelatedWords,
  etymologyLinkableWords,
  deckId,
}: {
  word: string
  dictionary: DictionaryInput
  savedId?: string | null
  initialPinnedSenseId?: string | null
  correctedFrom?: string
  initialDisplayLocale?: DisplayLocale
  noCard?: boolean
  relatedPosts?: Array<{ title: string; slug: string }>
  /** 語源パーツに一致する語根まとめ記事。収録デッキの下にデッキと同じカードで出す */
  rootPosts?: Array<{ title: string; slug: string; root: string; wordCount: number }>
  initialExistingDerivatives?: string[]
  /** deck 画面から modal で開いたときの deck.id。例文音声を deck_words.example 由来に切り替えるのに使う */
  deckId?: string | null
  /**
   * その単語が収録されている公式デッキ (Notion issue 3d2d…-7fcfc)。
   * 単語カード直下に DeckScrollStrip (Dashboard 等と共通) で表紙カルーセル表示。
   */
  containingDecks?: Array<{
    slug: string
    label?: string
    shortName: string
    wordCount: number
    imageSrc?: string
    isPremium: boolean
  }>
  /** 語源ツリーの仲間の単語 (SSR で取得。part_text 小文字 → 単語) */
  initialEtymologyRelatedWords?: Record<string, string[]>
  /** そのうち dictionary_cache を持つ語。これだけ <a href> にする */
  etymologyLinkableWords?: string[]
}) {
  const router = useRouter()
  // pin は /word/[word]/page.tsx を ISR 化したため searchParams を server で読まない。
  // URL (?pin=senseId) はマウント後に拾う。`useSearchParams()` は静的ページで
  // Suspense 境界を要求するので、ここでは window.location を直接見る。
  // モーダル用途で props 経由 (initialPinnedSenseId) も残しており、両方ある場合は
  // props 優先 (deck モーダル経由のケースを壊さない)。
  const [pinFromUrl, setPinFromUrl] = useState<string | null>(null)
  useEffect(() => {
    if (typeof window === 'undefined') return
    const p = new URL(window.location.href).searchParams.get('pin')
    if (p) setPinFromUrl(p)
  }, [word])
  const effectiveInitialPinnedSenseId = initialPinnedSenseId ?? pinFromUrl

  // Header と共有する表示言語
  const [displayLocale, setDisplayLocale] = useState<DisplayLocale>(initialDisplayLocale ?? 'ja')
  const tWord = messages[displayLocale].word

  useEffect(() => {
    // 初回: localStorage 未設定ならブラウザ言語で決める。
    if (!initialDisplayLocale) {
      const detected = detectDisplayLocale()
      if (detected !== displayLocale) setDisplayLocale(detected)
    }
    const syncDisplayLocale = () => {
      const savedLocale = window.localStorage.getItem(
        DISPLAY_LOCALE_STORAGE_KEY
      )

      if (savedLocale === 'en' || savedLocale === 'ja') {
        setDisplayLocale(savedLocale)
      }
    }

    window.addEventListener(
      DISPLAY_LOCALE_EVENT_NAME,
      syncDisplayLocale as EventListener
    )
    window.addEventListener('storage', syncDisplayLocale)

    return () => {
      window.removeEventListener(
        DISPLAY_LOCALE_EVENT_NAME,
        syncDisplayLocale as EventListener
      )
      window.removeEventListener('storage', syncDisplayLocale)
    }
  }, [])

  // Oxford raw / rewritten payload / normalized payload を共通 shape にそろえる
  const parsed = useMemo<ParsedDictionary>(() => {
    if (isOxfordPayload(dictionary)) {
      return parseOxfordPayload(dictionary, word)
    }

    if (isRewrittenPayload(dictionary)) {
      const senseGroups = Array.isArray(dictionary.senseGroups)
        ? dictionary.senseGroups
        : []

      const jaLocaleSenseMap = readJaLocaleSenseMap(dictionary)

      const senses: Record<string, ParsedLocalizedSenseItem[]> = {}

      senseGroups.forEach((group) => {
        const pos = String(group.partOfSpeech ?? '').toLowerCase()
        if (!pos) return

        const items: ParsedLocalizedSenseItem[] = (group.senses ?? []).map(
          (sense) => {
            const senseId = String(sense.senseId ?? '')
            const jaLocaleSense = jaLocaleSenseMap[senseId]

            const meaningEn = readLocalizedText(sense.definition)
            const exampleEn = readLocalizedExample(sense.example)

            const example =
              exampleEn?.en || jaLocaleSense?.exampleTranslation
                ? {
                    en: exampleEn?.en,
                    ja: jaLocaleSense?.exampleTranslation,
                  }
                : undefined

            return {
              senseId,
              meaning: {
                en: meaningEn.en,
                ja: jaLocaleSense?.meaning,
              },
              example,
              noteJa: jaLocaleSense?.note,
              hidden: jaLocaleSense?.hidden === true,
            }
          }
        )

        const validItems = items.filter(
          (sense) => Boolean(sense.senseId && sense.meaning.en) && !sense.hidden
        )

        if (validItems.length === 0) return

        const seenJa = new Set<string>()
        const dedupedItems: ParsedLocalizedSenseItem[] = []
        for (const item of validItems) {
          const jaKey = (item.meaning.ja ?? '').trim()
          if (jaKey && seenJa.has(jaKey)) continue
          if (jaKey) seenJa.add(jaKey)
          dedupedItems.push(item)
        }

        senses[pos] = dedupedItems
      })

      return {
        inflections: readStringArray(dictionary.inflections),
        synonyms: readStringArray(dictionary.synonyms),
        antonyms: readStringArray(dictionary.antonyms),
        derivatives: readStringArray(dictionary.derivatives),
        senses,
        lexicalUnits: Array.isArray(dictionary.lexicalUnits)
          ? dictionary.lexicalUnits.filter(isLexicalUnitLike)
          : [],
        etymology:
          typeof dictionary.etymology === 'string' ? dictionary.etymology : '',
        etymologyData: normalizeEtymologyData(dictionary.etymologyData),
        localizedEtymologyJa: readLocalizedEtymologyJa(dictionary),
      }
    }

    return normalizeParsedDictionary(dictionary)
  }, [dictionary, word])

  const {
    inflections,
    synonyms,
    antonyms,
    derivatives,
    senses,
    lexicalUnits,
    etymology,
    etymologyData,
    localizedEtymologyJa,
  } = parsed

  // 表示言語に応じて EntryCard 用の string shape に落とす
  const displaySenses = useMemo<Record<string, DisplaySenseItem[]>>(() => {
    return Object.fromEntries(
      Object.entries(senses).map(([pos, items]) => [
        pos,
        items.map((sense) => ({
          senseId: sense.senseId,
          meaning:
            displayLocale === 'ja'
              ? sense.meaning.ja ?? sense.meaning.en
              : sense.meaning.en,
          // 英語例文は常に保持する
          example: sense.example?.en,
          // 日本語モードのときだけ和訳を別フィールドで渡す
          exampleTranslation:
            displayLocale === 'ja' ? sense.example?.ja : undefined,
          note: displayLocale === 'ja' ? sense.noteJa : undefined,
        })),
      ])
    ) as Record<string, DisplaySenseItem[]>
  }, [displayLocale, senses])

  // Oxford raw から grammatical note を senseId ごとに抽出
// =========================
// grammarTags を senseId 単位で生成する
// - rewritten / normalized を優先
// - なければ Oxford raw fallback
// =========================
const grammarTags = useMemo<GrammarTagsBySense>(() => {
  const result: GrammarTagsBySense = {}

  // =========================
  // ① rewritten / normalized
  // =========================
  if (isRewrittenPayload(dictionary)) {
    // ---- ja locale から取得 ----
    const locales = isRecord(dictionary.locales) ? dictionary.locales : null
    const jaLocale = locales && isRecord(locales.ja) ? locales.ja : null

    const jaSenses =
      jaLocale && isRecord(jaLocale.senses)
        ? (jaLocale.senses as Record<string, unknown>)
        : {}

    Object.entries(jaSenses).forEach(([senseId, value]) => {
      if (!isRecord(value)) return

      if (Array.isArray(value.grammarTags)) {
        const tags = value.grammarTags
          .filter((item): item is string => typeof item === 'string')
          .flatMap((item) => splitGrammarNoteText(item))

        if (tags.length > 0) {
          result[senseId] = [...new Set(tags)]
        }
      }
    })

    // 口語・軽蔑的・古風などの位相ラベル（Oxford registerCodes）を先頭に足す
    const groups = Array.isArray(dictionary.senseGroups) ? dictionary.senseGroups : []
    groups.forEach((group) => {
      const groupSenses = isRecord(group) && Array.isArray(group.senses) ? group.senses : []
      groupSenses.forEach((sense) => {
        if (!isRecord(sense) || typeof sense.senseId !== 'string') return
        const codes = Array.isArray(sense.registerCodes)
          ? sense.registerCodes.filter((c): c is string => typeof c === 'string' && c.trim() !== '')
          : []
        if (codes.length === 0) return
        result[sense.senseId] = [...new Set([...codes, ...(result[sense.senseId] ?? [])])]
      })
    })

    return result
  }

  // =========================
  // ② Oxford raw fallback
  // =========================
  if (!isOxfordPayload(dictionary)) {
    return {}
  }

  const results = Array.isArray(dictionary.results) ? dictionary.results : []
  const lexicalEntries = results.flatMap(
    (result) => result.lexicalEntries ?? []
  )

  lexicalEntries.forEach((lexicalEntry) => {
    const pos = String(lexicalEntry.lexicalCategory?.id ?? '').toLowerCase()

    ;(lexicalEntry.entries ?? []).forEach((entry) => {
      ;(entry.senses ?? []).forEach((sense, senseIndex) => {
        const senseId =
          typeof sense.id === 'string' && sense.id.length > 0
            ? sense.id
            : `${toStableId(word)}__${toStableId(pos)}__${senseIndex + 1}`

        const senseTags = readGrammarNoteTexts(sense.notes)

        if (senseTags.length > 0) {
          result[senseId] = [...new Set(senseTags)]
        }

        ;(sense.subsenses ?? []).forEach((subsense, subsenseIndex) => {
          const subsenseId =
            typeof subsense.id === 'string' && subsense.id.length > 0
              ? subsense.id
              : `${senseId}__sub__${subsenseIndex + 1}`

          const subsenseTags = readGrammarNoteTexts(subsense.notes)

          if (subsenseTags.length > 0) {
            result[subsenseId] = [...new Set(subsenseTags)]
          }
        })
      })
    })
  })

  return result
}, [dictionary, word])

  const [savedWords, setSavedWords] = useState<string[]>([])
  const [resolvedSavedId, setResolvedSavedId] = useState<string | null>(savedId ?? null)
  const [resolvedPinnedSenseId, setResolvedPinnedSenseId] = useState<string | null>(effectiveInitialPinnedSenseId ?? null)
  // 認証状態キャッシュ (handleSave で毎回 auth.getUser() を await しないため)
  const [isAuthed, setIsAuthed] = useState(false)
  const authedUserIdRef = useRef<string | null>(null)
  // 「このセッションでユーザーが明示的に押した保存状態」。
  // mount 直後の fetchWordlists が DB の古いスナップショットを返して
  // 楽観更新を上書きする race condition を防ぐ (true=保存した / false=外した)。
  const saveIntentRef = useRef<Map<string, boolean>>(new Map())

  const firstSenseId = useMemo(() => {
    const firstGroup = Object.values(displaySenses)[0] ?? []
    return firstGroup[0]?.senseId ?? null
  }, [displaySenses])

  const [pinnedSenseId, setPinnedSenseId] = useState<string | null>(
    effectiveInitialPinnedSenseId ?? null
  )
  const [showUpgradeModal, setShowUpgradeModal] = useState(false)
  const [paywallVariant, setPaywallVariant] = useState<Exclude<PaywallVariant, 'none'> | null>(null)
  const [showSignupModal, setShowSignupModal] = useState(false)
  const [showShareMenu, setShowShareMenu] = useState(false)
  const shareBtnRef = useRef<HTMLButtonElement>(null)
  const [showCorrectionBanner, setShowCorrectionBanner] = useState(!!correctedFrom)

  // etymology parts ごとにDBから同一ルートを持つ単語を取得して relatedWords を補完
  const [enrichedEtymologyData, setEnrichedEtymologyData] = useState<EtymologyData | null>(null)
  // derivatives は AI が実在しない形も出すため、words テーブルに存在するものだけ表示
  // 初期値はサーバー側で filter 済み。SSR HTML に派生語リンクを出すために必要。
  const [existingDerivatives, setExistingDerivatives] = useState<string[]>(
    initialExistingDerivatives ?? []
  )

  useEffect(() => {
    if (etymologyData?.structure.type !== 'parts') {
      setEnrichedEtymologyData(etymologyData)
      return
    }
    const parts = etymologyData.structure.parts
    Promise.all(parts.map(p => fetchWordsByEtymologyPart(p.text)))
      .then(relatedPerPart => {
        setEnrichedEtymologyData({
          ...etymologyData,
          structure: {
            ...etymologyData.structure,
            parts: parts.map((p, i) => {
              const fetched = relatedPerPart[i]
              if (fetched.length === 0) return p
              const meanings: Record<string, string> = {}
              fetched.forEach(({ word, meaning }) => { if (meaning) meanings[word] = meaning })
              return {
                ...p,
                relatedWords: fetched.map(r => r.word),
                relatedWordMeanings: meanings,
              }
            }),
          },
        } as EtymologyData)
      })
  }, [etymologyData])

  useEffect(() => {
    if (derivatives.length === 0) {
      setExistingDerivatives([])
      return
    }
    const candidates = [...new Set(derivatives.map(d => d.toLowerCase()))]
    supabase
      .from('words')
      // dictionary_cache が無い語は /word/ が 404 になるのでリンクにしない
      .select('word, dictionary_cache!inner(word_id)')
      .in('word', candidates)
      .limit(candidates.length)
      .then(({ data }) => {
        const found = new Set((data ?? []).map((r: { word: string }) => r.word.toLowerCase()))
        setExistingDerivatives(derivatives.filter(d => found.has(d.toLowerCase())))
      })
  }, [derivatives])

  useEffect(() => {
    if (effectiveInitialPinnedSenseId) {
      setPinnedSenseId(effectiveInitialPinnedSenseId)
    } else {
      setPinnedSenseId(firstSenseId)
    }
  }, [word, firstSenseId, effectiveInitialPinnedSenseId])

  // sense のピン留め切り替え担当
  const handleTogglePin = async (senseId: string) => {
    if (senseId === pinnedSenseId) return
    setPinnedSenseId(senseId)
    if (resolvedSavedId) {
      await updatePinnedSense(resolvedSavedId, senseId)
    }
  }


  // マウント時と、後からログイン・ログアウトしたときに saved 状態を再取得。
  useAuthReload(async (userId, event) => {
    if (event === 'SIGNED_OUT' || !userId) {
      setIsAuthed(false)
      authedUserIdRef.current = null
      saveIntentRef.current.clear()
      setSavedWords([])
      setResolvedSavedId(null)
      return
    }
    setIsAuthed(true)
    authedUserIdRef.current = userId
    const list = (await fetchWordlists(userId)) as WordlistItem[]
    // DB スナップショットに対し、ユーザーがこのセッションで明示的に押した保存状態を上書き適用。
    // mount 時の非同期取得がタップ後に遅れて返ったときの保存ちらつきを防ぐ。
    const serverSet = new Set(list.map((item) => item.word))
    for (const [w, saved] of saveIntentRef.current) {
      if (saved) serverSet.add(w)
      else serverSet.delete(w)
    }
    setSavedWords([...serverSet])
    const thisItem = list.find((item) => item.word === word)
    if (thisItem) {
      setResolvedSavedId(thisItem.saved_id ?? null)
      if (thisItem.pinned_sense_id) {
        setResolvedPinnedSenseId(thisItem.pinned_sense_id)
        setPinnedSenseId(thisItem.pinned_sense_id)
      }
    }
  })

  // 単語の保存状態切り替え担当。
  // 以前は毎タップで supabase.auth.getUser() を await していたため体感 500ms〜 遅延していた。
  // 認証は useAuthReload でキャッシュしているので handleSave はネットワーク同期を挟まず即時 UI 反映する。
  const handleSave = async () => {
    if (!isAuthed || !authedUserIdRef.current) {
      // native では匿名で開始してから続行。Web は従来どおり modal。
      const ok = await ensureNativeGuestSession()
      if (!ok) { setShowSignupModal(true); return }
      // ensureNativeGuestSession 後は useAuthReload の SIGNED_IN で
      // isAuthed / authedUserIdRef が追従する。即時 UI 反映はせず、
      // 次タップで通常経路に乗る。
      return
    }

    const isSaved = savedWords.includes(word)
    const nextSaved = !isSaved

    // ユーザーの意図を記録 (後続の fetchWordlists に上書きさせない)
    saveIntentRef.current.set(word, nextSaved)

    // 楽観的更新：API応答を待たずに即時UI反映
    setSavedWords((prev) =>
      isSaved ? prev.filter((w) => w !== word) : [...prev, word]
    )

    const result = await toggleSaveStatus({
      word,
      dictionary,
    } as Parameters<typeof toggleSaveStatus>[0])

    if (result.success) {
      if (!isSaved) {
        toast.success(tWord.savedToast, { position: 'top-center' })
      }
    } else {
      // 失敗したらロールバック (intent も戻す)
      saveIntentRef.current.set(word, isSaved)
      setSavedWords((prev) =>
        isSaved ? [...prev, word] : prev.filter((w) => w !== word)
      )
      if (result.limitReached) {
        if (isNativePlatform()) {
          const variant = await decidePaywallVariant(authedUserIdRef.current)
          if (variant !== 'none') setPaywallVariant(variant)
        } else {
          setShowUpgradeModal(true)
        }
      }
    }
  }

  // IPA / audio を決定
  const pronunciation = useMemo(() => {
    // Oxford の公式音声 URL が最優先（フルURL）
    if (dictionary?.audio?.audioUrl) {
      return {
        phoneticSpelling: dictionary.ipa ?? undefined,
        audioFile: dictionary.audio.audioUrl,
      }
    }

    if (dictionary?.audio?.audioPath) {
      return {
        phoneticSpelling: dictionary.ipa ?? undefined,
        audioFile: `${SUPABASE_URL}/storage/v1/object/public/${dictionary.audio.audioPath}`,
      }
    }

    if (dictionary?.ipa) {
      return {
        phoneticSpelling: dictionary.ipa,
        audioFile: undefined,
      }
    }

    if (!isOxfordPayload(dictionary)) {
      return {
        phoneticSpelling: undefined,
        audioFile: undefined,
      }
    }

    const results = Array.isArray(dictionary.results) ? dictionary.results : []
    const lexicalEntries = results.flatMap(
      (result) => result.lexicalEntries ?? []
    )

    const pronunciationItem = lexicalEntries
      .flatMap((lexicalEntry) => lexicalEntry.entries ?? [])
      .flatMap((entry) => entry.pronunciations ?? [])
      .find((item) => item.audioFile || item.phoneticSpelling)

    return {
      phoneticSpelling: pronunciationItem?.phoneticSpelling,
      audioFile: pronunciationItem?.audioFile,
    }
  }, [dictionary])

  return (
    <div className={noCard ? 'bg-white' : 'min-h-screen bg-[#f8fafc] pb-12 md:pb-16'}>
    {/* SP top bar — 戻る + 検索バー + 共有 (Figma xe5UwVx38JWu5doqwXczQu / 2897:6526 準拠)
        外側の sticky 帯は幅 100% (ロゴ Header と同じ)、中身だけ max-w-[600px] mx-auto。 */}
    {dictionary && (
      <div className={`${noCard ? 'hidden' : ''} md:hidden sticky top-0 z-30 bg-white border-b border-line pt-[env(safe-area-inset-top)]`}>
        <div className="max-w-[600px] mx-auto h-14 flex items-center gap-2 px-2">
          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined' && window.history.length > 1) {
                router.back()
              } else {
                router.push('/dashboard')
              }
            }}
            className="p-2 rounded-full hover:bg-primary-subtle text-muted shrink-0"
            aria-label={tWord.back}
          >
            <MdArrowBackIosNew className="size-6" />
          </button>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('open-mobile-search', { detail: { initialValue: word } }))}
            className="flex-1 min-w-0 h-[33px] flex items-center gap-2 bg-white border border-line rounded-full pl-4 pr-3 text-left"
            aria-label={tWord.openSearch}
          >
            {/* 見ている単語をフォームに表示する (元仕様)。空検索窓には戻さない。 */}
            <span className="flex-1 min-w-0 truncate text-sm text-black">{word}</span>
            <HiSearch className="size-5 text-muted shrink-0" />
          </button>
          <button
            ref={shareBtnRef}
            type="button"
            onClick={() => {
              prefetchShareImage(`/word/${encodeURIComponent(word)}/card.png`)
              setShowShareMenu(true)
            }}
            className="p-2 rounded-full hover:bg-primary-subtle text-muted shrink-0"
            aria-label={tWord.share}
          >
            <MdIosShare className="size-6" />
          </button>
        </div>
      </div>
    )}
    {dictionary && (
      <ShareMenu
        open={showShareMenu}
        onClose={() => setShowShareMenu(false)}
        shareUrl={`https://www.rootlink.app/word/${encodeURIComponent(word)}`}
        shareText={buildShareText(word, dictionary as SavedWordDictionary, pinnedSenseId)}
        anchorRef={shareBtnRef}
        onShareX={() => shareViaClipboardAndX({
          cardUrl: `/word/${encodeURIComponent(word)}/card.png`,
          filename: `rootlink-${word}.png`,
          shareText: buildShareText(word, dictionary as SavedWordDictionary, pinnedSenseId),
          shareUrl: `https://www.rootlink.app/word/${encodeURIComponent(word)}`,
        })}
      />
    )}
    {showUpgradeModal && <UpgradeModal onClose={() => setShowUpgradeModal(false)} />}
    {paywallVariant && <NativePaywall variant={paywallVariant} onClose={() => setPaywallVariant(null)} />}
    {showSignupModal && <SignupRequiredModal onClose={() => setShowSignupModal(false)} />}
    {showCorrectionBanner && correctedFrom && (
      <div className="flex items-center justify-between bg-amber-50 border border-amber-200 text-amber-800 text-sm px-4 py-2 rounded-lg mb-0 mx-4 mt-3">
        <span>
          {displayLocale === 'ja' ? (
            <>
              <span className="font-mono">&ldquo;{correctedFrom}&rdquo;</span> {tWord.correctionPrefix}{' '}
              <span className="font-mono font-medium">&ldquo;{word}&rdquo;</span> {tWord.correctionSuffix}
            </>
          ) : (
            <>
              {tWord.correctionPrefix}{' '}
              <span className="font-mono font-medium">&ldquo;{word}&rdquo;</span>{' '}{tWord.correctionSuffix}{' '}
              <span className="font-mono">&ldquo;{correctedFrom}&rdquo;</span>
            </>
          )}
        </span>
        <button
          onClick={() => setShowCorrectionBanner(false)}
          className="ml-3 text-amber-600 hover:text-amber-800 text-lg leading-none"
          aria-label={tWord.closeBanner}
        >
          ×
        </button>
      </div>
    )}
    <EntryCard
      headword={word}
      pronunciation={pronunciation}
      usSpelling={dictionary && typeof dictionary === 'object' && 'usSpelling' in dictionary ? (dictionary as { usSpelling?: string }).usSpelling : undefined}
      etymology={etymology}
      etymologyData={enrichedEtymologyData ?? etymologyData}
      localizedEtymologyJa={localizedEtymologyJa}
      senses={displaySenses}
      lexicalUnits={lexicalUnits}
      inflections={inflections}
      synonyms={synonyms}
      derivatives={existingDerivatives}
      antonyms={antonyms}
      grammarTags={grammarTags}
      isBookmarked={savedWords.includes(word)}
      onSave={handleSave}
      onShare={dictionary && !noCard ? () => {
        prefetchShareImage(`/word/${encodeURIComponent(word)}/card.png`)
        setShowShareMenu(true)
      } : undefined}
      shareBtnRef={shareBtnRef}
      pinnedSenseId={pinnedSenseId}
      onTogglePin={handleTogglePin}
      displayLocale={displayLocale}
      noCard={noCard}
      initialEtymologyRelatedWords={initialEtymologyRelatedWords}
      etymologyLinkableWords={etymologyLinkableWords}
      deckId={deckId}
    />
    {/* 「この単語の内容を報告」は、EntryCard の直後・収録デッキ / 記事の前に
        置いておく (誤りに気づいたユーザーがすぐ動けるように)。 */}
    {!noCard && dictionary && (
      <ReportContentLink kind="word" content={word} />
    )}

    {/* 収録デッキカルーセル (単語カード直下)。該当なしなら何も出さない
        (フッターリンク集化を回避)。DeckScrollStrip は Dashboard / /decks /
        LP と共通のコンポーネント。Notion issue 3d2d…-7fcfc
        EN 表示では公式デッキが日本語試験 (TOEIC/英検 等) 中心なので出さない。 */}
    {displayLocale === 'ja' && containingDecks && containingDecks.length > 0 && (
      <section className="w-full mx-auto max-w-[600px] px-4 mt-4">
        <h2 className="text-xl font-bold text-gray-950 mb-3">{tWord.containingDecks}</h2>
        <DeckScrollStrip
          items={containingDecks.map((d) => ({
            key: d.slug,
            label: d.label,
            title: d.shortName,
            imageSrc: d.imageSrc,
            wordCount: d.wordCount,
            // 章単位の課金へ移行済みなので王冠バッジは出さない (/decks 一覧と揃える)
            href: `/decks/${d.slug}`,
          }))}
        />
      </section>
    )}

    {displayLocale === 'ja' && rootPosts && rootPosts.length > 0 && (
      <section className="w-full mx-auto max-w-[600px] px-4 mt-4">
        <h2 className="text-xl font-bold text-gray-950 mb-3">
          {rootPosts.length === 1 ? tWord.rootMore(rootPosts[0].root) : tWord.rootMoreMulti}
        </h2>
        <DeckScrollStrip
          items={rootPosts.map((p) => ({
            key: p.slug,
            label: tWord.rootLabel,
            title: p.root,
            imageSrc: `/blog/${p.slug}/cover.png`,
            imageFit: 'contain' as const,
            wordCount: p.wordCount,
            href: `/blog/${p.slug}`,
          }))}
        />
      </section>
    )}

    {displayLocale === 'ja' && relatedPosts && relatedPosts.length > 0 && (
      <section className="w-full mx-auto max-w-[600px] px-4 mt-3 mb-6">
        <h2 className="text-sm font-semibold text-muted mb-2">{tWord.relatedPosts}</h2>
        <ul className="space-y-2">
          {relatedPosts.map((post) => (
            <li key={post.slug}>
              <Link
                href={`/blog/${post.slug}`}
                className="block rounded-2xl border border-line bg-white px-4 py-3 text-sm font-medium text-gray-950 card-hover"
              >
                {post.title}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    )}

    </div>
  )
}