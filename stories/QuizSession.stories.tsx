import type { Meta, StoryObj } from '@storybook/react'
import QuizSession, { type QuizCard, type QuizEntry } from '../app/components/QuizSession'

// クイズ本体（`fixed inset-0` の全画面レイヤー）。Storybook では全画面プレビュー扱いにする。
// 音声は本番 API を叩くため Storybook 上では再生されなくてよい。ここでは見た目・遷移を確認する。

const meta: Meta<typeof QuizSession> = {
  title: 'Quiz/QuizSession',
  component: QuizSession,
  parameters: { layout: 'fullscreen' },
}
export default meta

type Story = StoryObj<typeof QuizSession>

const wordCard: QuizCard = {
  word: 'shove',
  ipa: 'ʃʌv',
  meaning: '（乱暴に）押しやる、突き飛ばす',
  meaningEn: 'to push (someone or something) with a rough, quick movement',
  example: 'She shoved him aside and marched into the room.',
  exampleJa: '彼女は彼を押しのけて部屋に入っていった。',
  senseId: 'sense-1',
  pos: 'verb',
}

const phraseCard: QuizCard = {
  word: 'shove off',
  meaning: '立ち去る、出発する',
  meaningEn: 'to leave, especially in a boat',
  example: 'Shove off — I want to be alone.',
  exampleJa: 'あっちへ行って。一人にしてほしいの。',
  phrase_card_id: 'phrase-1',
}

const wordOnlyCard: QuizCard = {
  word: 'ephemeral',
  ipa: 'ɪˈfɛm(ə)rəl',
  meaning: 'つかの間の、短命の',
  meaningEn: 'lasting for a very short time',
  senseId: 'sense-eph',
  pos: 'adjective',
}

const entries: QuizEntry[] = [
  { word: 'shove', dictionary: null },
  { word: 'shove off', dictionary: null, phrase_card_id: 'phrase-1' },
  { word: 'ephemeral', dictionary: null },
]

export const SingleCard: Story = {
  name: '1問だけ (回答して結果画面まで確認)',
  args: {
    initialCards: [wordCard],
    entries,
    onQuit: () => {},
  },
}

export const WithExample: Story = {
  name: '例文モード（デフォルト）',
  args: {
    initialCards: [wordCard, phraseCard, wordOnlyCard],
    entries,
    onQuit: () => {},
  },
}

export const WordOnlyStart: Story = {
  name: '例文なしカード（word モード強制）',
  args: {
    initialCards: [wordOnlyCard, wordCard],
    entries,
    onQuit: () => {},
  },
}

export const PhraseCard: Story = {
  name: 'フレーズカード',
  args: {
    initialCards: [phraseCard],
    entries,
    onQuit: () => {},
  },
}

const speakingCards: QuizCard[] = [
  { word: 'speaking:0001', meaning: '（人の）世話をする', meaningEn: '', example: "Could you look after my cat while I'm away?", exampleJa: '留守の間、猫の面倒を見てもらえる？', speaking: { phrase: 'look after someone', ja_highlight: ['面倒を見て'], en_highlight: ['look after'], phrase_card_id: 'phrase-1', word: null } },
  { word: 'speaking:0002', meaning: 'AからBに移る', meaningEn: '', example: 'I switched from advertising to IT.', exampleJa: '広告業界からIT業界に移りました。', speaking: { phrase: 'switch from A to B', ja_highlight: ['移りました'], en_highlight: ['switched from', 'to'], phrase_card_id: null, word: null, subject_hint: 'I', note: { explanation: 'from のあとに元の場所、to のあとに今の場所を置きます。逆にすると意味が反対になります。', example_en: 'She switched from tea to coffee.', example_ja: '彼女は紅茶からコーヒーに変えた。', example_ja_highlight: ['変えた'] } } },
  // 見出しの空き（...）は ~ で出し、例文は強調部分のデータで光らせる
  { word: 'speaking:0004', meaning: '〜に1回', meaningEn: '', example: 'Should I take the test once every three months?', exampleJa: '3か月に1回試験を受けたほうがいい？', speaking: { phrase: 'once every ...', ja_highlight: ['3か月に1回'], en_highlight: ['once every three months'], phrase_card_id: null, word: null, note: { explanation: 'once のあとに every と期間を続けると「〜に1回」になります。three months は複数形のままで、a や the は付けません。2回なら twice every three months です。', example_en: 'I see my dentist once every six months.', example_ja: '私は半年に1回歯医者に行く。', example_en_highlight: ['once every six months'], example_ja_highlight: ['半年に1回'] } } },
  // 解説がまだ無い文。表現と意味だけのカードになる
  { word: 'speaking:0003', meaning: '〜を切らす', meaningEn: '', example: 'We ran out of milk.', exampleJa: '牛乳を切らしちゃった。', speaking: { phrase: 'run out of something', ja_highlight: ['切らしちゃった'], en_highlight: ['ran out of'], phrase_card_id: null, word: null } },
]

export const Speaking: Story = {
  name: '瞬間英作文 (和訳を見て英文を言う)',
  args: {
    initialCards: speakingCards,
    entries: speakingCards.map(c => ({ word: c.word, dictionary: null, speaking: c.speaking })),
    onQuit: () => {},
  },
}

export const PhraseWithIllustration: Story = {
  name: 'フレーズ (答えに絵あり)',
  args: {
    initialCards: [{ word: 'get cold feet', meaning: 'おじけづく、土壇場で尻込みする', meaningEn: '', example: 'He got cold feet the day before the job interview.', exampleJa: '彼は面接の前日になっておじけづいた。', phrase_card_id: '3a1e7fd6-e919-47a7-9899-89c7ed47ea8f' }],
    entries: [{ word: 'get cold feet', dictionary: null, phrase_card_id: '3a1e7fd6-e919-47a7-9899-89c7ed47ea8f' }],
  },
}

export const PhraseBritish: Story = {
  name: 'フレーズ (イギリス英語のラベル)',
  args: {
    initialCards: [{ word: 'loads of', meaning: 'たくさんの〜', meaningEn: '', example: 'She had taken loads of photos of my windows.', exampleJa: '彼女は私の部屋の窓の写真をたくさん撮っていました。', phraseLocale: 'en-GB', phrase_card_id: 'story-british' }],
    entries: [{ word: 'loads of', dictionary: null, phrase_card_id: 'story-british', phrase_locale: 'en-GB' }],
  },
}
