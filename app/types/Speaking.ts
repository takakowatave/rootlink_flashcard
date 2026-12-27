/** 答えの画面に出す、覚える表現の解説 */
export type SpeakingNote = {
  explanation: string
  example_en: string | null
  example_ja: string | null
  /** 例文の和訳のうち表現にあたる部分 */
  example_ja_highlight?: string[]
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
  /** RootLink に表現カードが無い文の解説 */
  note?: SpeakingNote
  /** 和訳だけでは主語が決まらない文に添える主語（We など） */
  subject_hint?: string
  /** 'meaning' の文は、和訳から英文を言う代わりに、表現を見て意味を思い出す（語彙ストック） */
  recall?: 'meaning'
  /** 会話で使った日（2026-12-27）。分かっている文だけに入る */
  date?: string
}
