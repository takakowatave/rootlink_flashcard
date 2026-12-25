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
