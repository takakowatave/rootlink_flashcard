export const LABEL_ORDER = ['TOEIC', 'IELTS', 'TOEFL', '英検']

// 場面ごとに分けた会話表現デッキのラベル。教材一覧とダッシュボードに専用の並びで出す
export const CONVERSATION_LABEL = '会話表現'

// ダッシュボードの試験対策の並びには入れないラベル
export const SERIES_LABELS = [CONVERSATION_LABEL, '英会話']
export const DECKS_PAGE_LABEL_ORDER = [CONVERSATION_LABEL, ...LABEL_ORDER, '英会話']

// 会話表現デッキの並び順と表紙。けんか系の場面は目立たせないよう後ろに置く
const CONVERSATION_SCENES: { title: string; image: string }[] = [
  { title: 'あいさつ', image: '/deck-covers/conversation/greeting.jpg' },
  { title: 'ほめる', image: '/deck-covers/conversation/praise.jpg' },
  { title: 'お願い', image: '/deck-covers/conversation/request.jpg' },
  { title: '旅行', image: '/deck-covers/conversation/travel.jpg' },
  { title: '食事', image: '/deck-covers/conversation/food.jpg' },
  { title: '買い物', image: '/deck-covers/conversation/shopping.jpg' },
  { title: '仕事', image: '/deck-covers/conversation/work.jpg' },
  { title: '家・家族', image: '/deck-covers/conversation/home.jpg' },
  { title: 'びっくり', image: '/deck-covers/conversation/surprise.jpg' },
  { title: 'ようす', image: '/deck-covers/conversation/description.jpg' },
  { title: 'ツッコミ', image: '/deck-covers/conversation/retort.jpg' },
  { title: 'もめごと', image: '/deck-covers/conversation/argument.jpg' },
]

// シリーズ系 (会話表現・英会話) はデッキ名が長く「ラベル+級」の形でもないので、表示を分ける
export function isSeriesLabel(label: string): boolean {
  return SERIES_LABELS.includes(label)
}

// デッキ画面のヘッダーなどに出す名前。試験系は「TOEIC600」、シリーズ系はデッキ名そのまま
export function deckHeaderTitle(name: string, label: string): string {
  return isSeriesLabel(label) ? name : `${label}${toShortName(name, label)}`
}

// 教材カード (DeckCard) に出す名前。シリーズ系は「｜」より前だけにしてラベルを重ねない
export function deckCardTitle(name: string, label: string): { label?: string; title: string } {
  if (isSeriesLabel(label)) return { title: name.split('｜')[0].trim() }
  return { label, title: toShortName(name, label) }
}

const DECK_IMAGES: Record<string, string> = {
  'TOEIC-頻出': '/deck-covers/toeic-frequent.png',
  'TOEIC-600': '/deck-covers/toeic-600.png',
  'TOEIC-730': '/deck-covers/toeic-730.png',
  'TOEIC-860': '/deck-covers/toeic-860.png',
  'TOEIC-990': '/deck-covers/toeic-990.png',
  'IELTS-5.5': '/deck-covers/ielts-5.5.png',
  'IELTS-6.5': '/deck-covers/ielts-6.5.png',
  'IELTS-7.5': '/deck-covers/ielts-7.5.png',
  'TOEFL-iBT 60': '/deck-covers/toefl-60.png',
  'TOEFL-iBT 80': '/deck-covers/toefl-80.png',
  'TOEFL-iBT 100': '/deck-covers/toefl-100.png',
  'TOEFL-60': '/deck-covers/toefl-60.png',
  'TOEFL-80': '/deck-covers/toefl-80.png',
  'TOEFL-100': '/deck-covers/toefl-100.png',
  '英検-準1級': '/deck-covers/eiken-jun1.png',
  '英検-1級': '/deck-covers/eiken-1.png',
  '英会話-瞬間英作文': '/dashboard/hard-words.png',
  '英会話-語彙ストック': '/deck-covers/toefl-100.png',
}

export function toShortName(name: string, label: string) {
  return name.replace(new RegExp(`^${label}\\s*`), '').replace(/\+$/, '').trim() || name
}

export function getDeckImage(label: string, shortName: string): string | undefined {
  if (label === CONVERSATION_LABEL) {
    const { title } = deckCardTitle(shortName, label)
    return CONVERSATION_SCENES.find((s) => s.title === title)?.image
  }
  return DECK_IMAGES[`${label}-${shortName}`]
}

// ラベルごとの難易度順 (低→高)。leftmost=最易。
const DIFFICULTY_ORDER: Record<string, string[]> = {
  TOEIC: ['頻出', '600', '730', '860', '990'],
  IELTS: ['5.5', '6.5', '7.5'],
  TOEFL: ['iBT 60', 'iBT 80', 'iBT 100', '60', '80', '100'],
  英検: ['準1級', '1級'],
}

function difficultyRank(label: string, shortName: string): number {
  if (label === CONVERSATION_LABEL) {
    const { title } = deckCardTitle(shortName, label)
    const index = CONVERSATION_SCENES.findIndex((s) => s.title === title)
    return index === -1 ? 999 : index
  }
  const order = DIFFICULTY_ORDER[label]
  if (!order) return 999
  const idx = order.indexOf(shortName)
  return idx === -1 ? 999 : idx
}

const NEW_DECK_DAYS = 30

/** 追加から 30 日以内の教材か。日がたてば自動で false になる */
export function isNewDeck(createdAt: string | null | undefined, now: number = Date.now()): boolean {
  if (!createdAt) return false
  return now - new Date(createdAt).getTime() < NEW_DECK_DAYS * 24 * 60 * 60 * 1000
}

export type DeckSortable = { name: string; label: string; is_premium: boolean }

// 無料 (leftmost) → 難易度昇順 で並び替え
export function sortDecksByDifficulty<T extends DeckSortable>(decks: T[]): T[] {
  return [...decks].sort((a, b) => {
    if (a.is_premium !== b.is_premium) return a.is_premium ? 1 : -1
    const rankA = difficultyRank(a.label, toShortName(a.name, a.label))
    const rankB = difficultyRank(b.label, toShortName(b.name, b.label))
    if (rankA !== rankB) return rankA - rankB
    return a.name.localeCompare(b.name)
  })
}
