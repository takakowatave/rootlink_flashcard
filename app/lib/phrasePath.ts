import { stripPhraseParens } from '@/lib/phraseDisplay'

// 熟語ページの URL。サイト内リンク (PhraseCard / PhraseCardEmbed) と同じく空白を _ にした形に統一する。
// canonical・サイトマップ・関連表現リンクはすべてこの形を使う。
export function phrasePath(phrase: string): string {
  return `/word/${encodeURIComponent(stripPhraseParens(phrase).replace(/\s+/g, '_'))}`
}
