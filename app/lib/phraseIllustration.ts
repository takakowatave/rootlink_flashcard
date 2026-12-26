import phraseImages from '@/data/phraseImages.json'

// Cuppa English アプリの表現イラスト。public/phrases/<phrase_cards.id>.jpg (720×720)。
// 画像を足すときは cuppaenglish の scripts/sync-phrase-images.py の出力 (画像と phraseImages.json) をコピーする。
const WITH_IMAGE = new Set<string>(phraseImages)

export function phraseIllustrationSrc(phraseCardId: string): string | undefined {
  return WITH_IMAGE.has(phraseCardId) ? `/phrases/${phraseCardId}.jpg` : undefined
}
