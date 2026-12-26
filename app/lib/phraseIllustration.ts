import phraseImages from '@/data/phraseImages.json'

// Cuppa English アプリの表現イラスト。public/phrase-images/<phrase_cards.id>.jpg (720×720)。
// /phrases は管理画面のパスで robots.txt が拒否しているため、画像は別フォルダに置く。
// 画像を足すときは cuppaenglish の scripts/sync-phrase-images.py の出力 (画像と phraseImages.json) をコピーする。
const WITH_IMAGE = new Set<string>(phraseImages)

export function phraseIllustrationSrc(phraseCardId: string): string | undefined {
  return WITH_IMAGE.has(phraseCardId) ? `/phrase-images/${phraseCardId}.jpg` : undefined
}
