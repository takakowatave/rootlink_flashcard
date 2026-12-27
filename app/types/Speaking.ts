/** 答えの画面に出す、覚える表現の解説 */
export type SpeakingNote = {
  explanation: string
  example_en: string | null
  example_ja: string | null
}

/** 瞬間英作文の 1 文に付く情報（deck_words.speaking）。文そのものは example / example_translation */
export type SpeakingInfo = {
  phrase: string
  /** 文の中で覚える表現にあたる部分（前から順） */
  ja_highlight: string[]
  en_highlight: string[]
  /** RootLink の解説の引き先。表現か単語のどちらか。両方無ければ解説は出さない */
  phrase_card_id: string | null
  word: string | null
  /** この文のために書いた解説。無ければ phrase_card_id の解説を使う */
  note?: SpeakingNote
  /** 会話で使った日（2026-12-27）。分かっている文だけに入る */
  date?: string
}
