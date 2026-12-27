import phraseImages from '@/data/phraseImages.json'

// Cuppa English アプリの表現イラスト。public/phrase-images/<phrase_cards.id>.jpg (720×720)。
// /phrases は管理画面のパスで robots.txt が拒否しているため、画像は別フォルダに置く。
// 画像を足すときは cuppaenglish の scripts/sync-phrase-images.py の出力 (画像と phraseImages.json) をコピーする。
const WITH_IMAGE = new Set<string>(phraseImages)

// 見出しの形だけが違う同じ表現。左のカードには右のカードの絵を使う
const SAME_PHRASE: Record<string, string> = {
  '8f1422fe-2c3b-4c35-9b0f-59cd49ad1706': '924a3aab-b928-414e-a42c-4be95198397d', // look after → look after someone
  '2c9e0e72-b97c-4fc0-93ff-e35274d2b26b': 'c7fc8154-8c02-4fa5-a820-76e0e86d6d23', // not have something → i'm not having something
  '8428d37e-f38c-4ae4-b58f-7439ed626716': '1d91f1d3-e11b-4754-bd24-ad447b5e53ef', // be keen to → be keen to do something
}

export function phraseIllustrationSrc(phraseCardId: string): string | undefined {
  const id = SAME_PHRASE[phraseCardId] ?? phraseCardId
  return WITH_IMAGE.has(id) ? `/phrase-images/${id}.jpg` : undefined
}
