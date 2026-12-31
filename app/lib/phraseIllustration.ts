import phraseImages from '@/data/phraseImages.json'

// Cuppa English の表現イラスト。public/phrase-images/<名前>.webp (600×600)。
// 名前とキーは phrase_cards.id の先頭8文字。複数の表現が同じ絵を使うものは reuse に絵の名前がある。
// /phrases は管理画面のパスで robots.txt が拒否しているため、画像は別フォルダに置く。
// 絵を足す・差し替えるときは scripts/build-phrase-images.py で画像と phraseImages.json を作り直す。
const OWN = new Set<string>(phraseImages.own)
const REUSE: Record<string, string> = phraseImages.reuse

// 見出しの形だけが違う同じ表現。左のカードには右のカードの絵を使う
const SAME_PHRASE: Record<string, string> = {
  '8f1422fe': '924a3aab', // look after → look after someone
  '2c9e0e72': 'c7fc8154', // not have something → i'm not having something
  '8428d37e': '1d91f1d3', // be keen to → be keen to do something
}

// 会話表現の1語の見出しのうち、/word/<語> で辞書の単語ページが開くもの。そちらにも同じ絵を出す。
// 辞書の先頭の意味と絵が合わない語は入れない (brilliant・cheers・lift・term・row・boot など)
const WORD_TO_PHRASE_CARD: Record<string, string> = {
  appraisal: 'df0b354f',
  banter: '5f1cd3e9',
  bin: '34402089',
  blimey: 'b44cf50c',
  brew: '2e68a255',
  codswallop: '4f067456',
  cupboard: '62791335',
  cuppa: '1e525a7f',
  dispensable: '6db035b6',
  dodgy: '7ab22715',
  draughty: '8a75e3c3',
  git: '30830062',
  gormless: '18201ace',
  jumper: '95c10fca',
  kip: '78d09c63',
  knackered: '87208d49',
  mate: 'd2ea84f9',
  pint: 'feff0000',
  queue: '6653937e',
  quieten: '5d8e678e',
  scapegoat: '3da025b8',
  scarper: '7159cd28',
  shirty: '4d032c58',
  turnover: '5752d7cd',
}

function srcForKey(phraseKey: string): string | undefined {
  const key = SAME_PHRASE[phraseKey] ?? phraseKey
  const name = OWN.has(key) ? key : REUSE[key]
  return name ? `/phrase-images/${name}.webp` : undefined
}

export function phraseIllustrationSrcForWord(word: string): string | undefined {
  const key = WORD_TO_PHRASE_CARD[word]
  return key ? srcForKey(key) : undefined
}

export function phraseIllustrationSrc(phraseCardId: string): string | undefined {
  return srcForKey(phraseCardId.slice(0, 8))
}
