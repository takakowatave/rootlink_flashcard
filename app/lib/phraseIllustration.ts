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

// 会話表現の1語の見出しのうち、/word/<語> で辞書の単語ページが開くもの。そちらにも同じ絵を出す。
// brilliant・cheers・kip は辞書の先頭の意味と絵が合わないので入れない
const WORD_TO_PHRASE_CARD: Record<string, string> = {
  bin: '34402089-2799-4029-be08-e6e3b69e0178',
  blimey: 'b44cf50c-6f8a-4c28-aa5b-a75438ae41eb',
  brew: '2e68a255-c46d-442c-af33-50c8bb98564a',
  cupboard: '62791335-7e84-4856-9af3-84c9da8ef254',
  cuppa: '1e525a7f-a6e1-4a7f-8e95-641da4e77c2c',
  dodgy: '7ab22715-762c-419b-a334-b84c35df944f',
  draughty: '8a75e3c3-941e-4a0c-a2cf-a05cf732921e',
  jumper: '95c10fca-8b4d-40d3-b740-25231a15f0d1',
  knackered: '87208d49-593d-4457-9c98-21d45815f745',
  pint: 'feff0000-03d6-4f5a-9f82-cccd898bf78d',
  queue: '6653937e-f28e-4ba6-9a23-1f1b5c70d447',
}

export function phraseIllustrationSrcForWord(word: string): string | undefined {
  const id = WORD_TO_PHRASE_CARD[word]
  return id ? phraseIllustrationSrc(id) : undefined
}

export function phraseIllustrationSrc(phraseCardId: string): string | undefined {
  const id = SAME_PHRASE[phraseCardId] ?? phraseCardId
  return WITH_IMAGE.has(id) ? `/phrase-images/${id}.jpg` : undefined
}
