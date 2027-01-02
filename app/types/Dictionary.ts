/**
 * Dictionary.ts
 * 辞書ペイロードの共通型
 * - RewrittenPayload: API / dictionary_cache の完全形
 * - SavedWordDictionary: RewrittenPayload の型エイリアス（後方互換）
 */

import type { EtymologyData } from './Etymology'
import type { LexicalUnit, SimpleLexicalUnit } from './LexicalUnit'

export type RewrittenSense = {
  senseId?: string
  definition?: string
  example?: string
  patterns?: unknown
  /** Oxford の位相ラベル（informal / derogatory / dated など） */
  registerCodes?: string[]
  /** その意味が使われる分野（computing / medicine など）。表示名は GrammarTags の DOMAIN_LABELS */
  domains?: string[]
}

export type RewrittenSenseGroup = {
  partOfSpeech?: string
  senses?: RewrittenSense[]
}

export type RewrittenPayload = {
  senseGroups?: RewrittenSenseGroup[]
  inflections?: string[]
  synonyms?: string[]
  antonyms?: string[]
  derivatives?: string[]
  lexicalUnits?: Array<LexicalUnit | SimpleLexicalUnit>
  etymology?: string
  etymologyData?: EtymologyData | null
  ipa?: string
  /** 見出しが英綴りのとき、対応する米綴り（例: analyse → analyze） */
  usSpelling?: string
  audio?: { audioUrl?: string; audioPath?: string }
  locales?: {
    ja?: {
      senses?: Record<
        string,
        {
          meaning?: string | null
          exampleTranslation?: string | null
          grammarTags?: string[] | null
          /** 意味の補足（見出しの（）に詰めず別欄に出す） */
          note?: string | null
          /** 似た意味をまとめるために隠す sense */
          hidden?: boolean | null
        }
      >
      etymology?: {
        originLanguageLabel?: string | null
        description?: string | null
        sourceMeaning?: string | null
        hook?: string | null
      }
    }
  }
}

/** quiz / wordlist で使う型エイリアス（RewrittenPayload と同一） */
export type SavedWordDictionary = RewrittenPayload

// --- 旧 SavedWordSense / SavedWordSenseGroup は型エイリアスとして残す（削除予定） ---
/** @deprecated Use RewrittenSense */
export type SavedWordSense = RewrittenSense
/** @deprecated Use RewrittenSenseGroup */
export type SavedWordSenseGroup = RewrittenSenseGroup
