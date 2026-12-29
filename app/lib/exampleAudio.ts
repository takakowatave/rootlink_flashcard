// 例文の音声の取り方。例文を出す部品（SenseExample・QuizAnswer）は、これを必ず受け取る。
// 音声が無い例文は null を明示して渡す（渡し忘れは型エラーになり、アイコンだけ消えることがない）。
export type ExampleAudio = {
  endpoint: string
  body: Record<string, string | number>
  /** すでに分かっている音声の URL。あればサーバーに聞かずに流す */
  url?: string | null
}

/** 表現カードの1つ目の例文（phrase_cards.example_en） */
export function phraseExampleAudio(phraseCardId: string, url?: string | null): ExampleAudio {
  return { endpoint: '/audio/phrase', body: { phrase_card_id: phraseCardId }, url }
}

/** 意味ごとの例文（phrase_cards.senses） */
export function phraseSenseExampleAudio(phraseCardId: string, senseId: string): ExampleAudio {
  return { endpoint: '/audio/phrase', body: { phrase_card_id: phraseCardId, sense_id: senseId } }
}

/** 熟語ページの追加の例文（phrase_cards.extra_examples の index 番目） */
export function phraseExtraExampleAudio(phraseCardId: string, index: number): ExampleAudio {
  return { endpoint: '/audio/phrase', body: { phrase_card_id: phraseCardId, extra_index: index } }
}

/** 辞書の単語の例文。deckId を渡すと、その教材で差し替えた例文の音声になる */
export function wordExampleAudio(word: string, senseId: string, deckId?: string | null, url?: string | null): ExampleAudio {
  return {
    endpoint: '/audio/word/example',
    body: { word, sense_id: senseId, ...(deckId ? { deck_id: deckId } : {}) },
    url,
  }
}
