import type { DisplayLocale } from '@/types/DisplayLocale'
import type { SpeakingInfo } from '@/types/Speaking'
import type { WordDetailEntry } from '@/lib/wordDetailStack'

// 瞬間英作文の行は deck_words.word / quiz_results.word に「speaking:0001」の形の番号を入れる。
// 同じ表現の文が複数あっても記録が混ざらず、単語の復習からも外せる。
export const SPEAKING_KEY_PATTERN = 'speaking:%'
export const SPEAKING_KEY_REGEX = /^speaking:\d{4}$/

/** 覚える表現の単語を頭文字だけにする（look after → l___ a____） */
export function toInitialHint(text: string): string {
  return text.replace(/[A-Za-z]+/g, w => w[0] + '_'.repeat(w.length - 1))
}

/** 文を [テキスト, 覚える表現か] に分ける */
export function splitByHighlight(text: string, highlight: string[]): Array<[string, boolean]> {
  const parts: Array<[string, boolean]> = []
  let pos = 0
  for (const segment of highlight) {
    const at = text.indexOf(segment, pos)
    if (at < 0) continue
    parts.push([text.slice(pos, at), false], [segment, true])
    pos = at + segment.length
  }
  parts.push([text.slice(pos), false])
  return parts.filter(([t]) => t !== '')
}

/** 解説モーダルに渡す形。RootLink に解説が無い文は null */
export function speakingDetailEntry(speaking: SpeakingInfo): WordDetailEntry | null {
  if (!speaking.phrase_card_id && !speaking.word) return null
  return {
    word: speaking.word ?? speaking.phrase,
    dictionary: null,
    phrase_card_id: speaking.phrase_card_id,
  }
}

/** 瞬間英作文のデッキで、章の代わりに出す月ごとのまとまり */
export type SpeakingSection = { label: string; words: string[] }

const SECTION_SIZE = 50

// 最初に入れた文には日付が無い。番号は新しい順なので、作成日の分かる数か所から見積もった
// 「その月の最後の番号」で目安の月を出す。speaking.date が入った文はそちらを使う
const ESTIMATED_MONTHS: ReadonlyArray<{ month: string; lastNo: number }> = [
  { month: '2026-12', lastNo: 180 },
  { month: '2026-11', lastNo: 410 },
  { month: '2026-10', lastNo: 611 },
  { month: '2026-09', lastNo: 783 },
  { month: '2026-08', lastNo: 954 },
]

function estimateMonth(word: string): string {
  const no = Number(word.split(':')[1])
  return ESTIMATED_MONTHS.find(m => no <= m.lastNo)?.month ?? ''
}

/** 「最近の50文」に入れる文の数 */
export const RECENT_SPEAKING_COUNT = 50

function monthLabel(month: string | undefined, isEstimate: boolean, newestYear: string, locale: DisplayLocale): string {
  if (!month) return locale === 'ja' ? 'そのほか' : 'Others'
  const [year, m] = month.split('-')
  if (locale === 'ja') {
    return `${year === newestYear ? '' : `${year}年`}${Number(m)}月${isEstimate ? 'ごろ' : ''}`
  }
  const name = new Date(Date.UTC(Number(year), Number(m) - 1)).toLocaleString('en-GB', {
    month: 'long', timeZone: 'UTC', ...(year === newestYear ? {} : { year: 'numeric' }),
  })
  return isEstimate ? `Around ${name}` : name
}

/** 新しい月から並べ、文の多い月は 50 文ずつに分ける。月の分からない文は最後にまとめる */
export function buildSpeakingSections(
  entries: Array<{ word: string; position: number; speaking?: SpeakingInfo | null }>,
  locale: DisplayLocale,
): SpeakingSection[] {
  const byMonth = new Map<string, { words: string[]; isEstimate: boolean }>()
  for (const { word, speaking } of [...entries].sort((a, b) => a.position - b.position)) {
    const month = speaking?.date?.slice(0, 7) ?? estimateMonth(word)
    const group = byMonth.get(month) ?? { words: [], isEstimate: false }
    group.words.push(word)
    group.isEstimate ||= !speaking?.date
    byMonth.set(month, group)
  }
  const months = Array.from(byMonth).sort(([a], [b]) => b.localeCompare(a))
  const newestYear = months[0]?.[0].slice(0, 4) ?? ''
  return months.flatMap(([month, { words, isEstimate }]) => {
    const label = monthLabel(month || undefined, isEstimate, newestYear, locale)
    const parts = Math.ceil(words.length / SECTION_SIZE)
    return Array.from({ length: parts }, (_, i) => ({
      label: parts === 1 ? label : locale === 'ja' ? `${label}（${i + 1}）` : `${label} (${i + 1})`,
      words: words.slice(i * SECTION_SIZE, (i + 1) * SECTION_SIZE),
    }))
  })
}
