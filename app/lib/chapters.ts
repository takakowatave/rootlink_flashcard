import { CONVERSATION_LABEL } from './deckDisplay'

const CHAPTER_SIZE = 50
const CONVERSATION_CHAPTER_SIZE = 20

/** 1 章の語数。会話表現は 1 デッキが小さいので 20 個ずつに区切る */
export function chapterSizeOf(deckLabel: string): number {
  return deckLabel === CONVERSATION_LABEL ? CONVERSATION_CHAPTER_SIZE : CHAPTER_SIZE
}

export function chapterOfPosition(position: number, deckLabel: string): number {
  return Math.floor(position / chapterSizeOf(deckLabel)) + 1
}

export function chapterCount(totalWords: number, deckLabel: string): number {
  if (totalWords <= 0) return 0
  return Math.ceil(totalWords / chapterSizeOf(deckLabel))
}

type ChapterDeck = { label: string; is_premium: boolean }

/**
 * 無料プランで開ける章数。
 * - is_premium=false のデッキは全章無料
 * - 会話表現は最初の 1 章（20 個）だけ
 * - そのほかの is_premium=true のデッキは max(1, min(4, floor(章数/2)))
 * 数字を変えたいときはこの関数だけ書き換える。
 */
export function freeChapterCount(deck: ChapterDeck, totalChapters: number): number {
  if (!deck.is_premium) return totalChapters
  if (totalChapters <= 0) return 0
  if (deck.label === CONVERSATION_LABEL) return 1
  return Math.max(1, Math.min(4, Math.floor(totalChapters / 2)))
}

export function isChapterLocked(
  chapterNo: number,
  deck: ChapterDeck,
  totalChapters: number,
  plan: 'premium' | 'free' | null,
): boolean {
  if (plan === 'premium') return false
  return chapterNo > freeChapterCount(deck, totalChapters)
}
