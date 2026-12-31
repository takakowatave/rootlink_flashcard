'use client'

import { Children, Fragment, isValidElement, type ReactNode } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeRaw from 'rehype-raw'
import rehypeSlug from 'rehype-slug'
import PhraseCardEmbed, { type EmbeddedPhrase } from '@/components/PhraseCardEmbed'
import PhraseCheki from '@/components/blog/PhraseCheki'
import WordCardEmbed from '@/components/WordCardEmbed'
import WordCheckList from '@/components/blog/WordCheckList'
import ExampleBlock from '@/components/blog/ExampleBlock'
import HighlightedText from '@/components/blog/HighlightedText'
import type { SavedWordDictionary } from '@/types/Dictionary'

type Props = {
  content: string
  highlightTerms?: string[]
  phraseMap: Record<string, EmbeddedPhrase>
  wordCardMap?: Record<string, SavedWordDictionary | null>
}

// 本文中の <phrase-card id="..." />、<phrase-illustration id="..." /> (絵だけ)、<word-card word="..." sense="..." /> を
// 統一マーカーに置換 → split で分割 → 順番に埋め込みコンポーネントに差し替える。
const PHRASE_CARD_RE = /<phrase-card\s+id=["']([^"']+)["']\s*(?:\/>|><\/phrase-card>)/gi
// phrase_cards に無い語は id の代わりに image="revise"（public/phrase-images/revise.webp）と書く。
// phrase / meaning を書くと、カードの見出しと意味の代わりに使う。
const PHRASE_ILLUSTRATION_RE = /<phrase-illustration\s+([^>]*?)\s*(?:\/>|><\/phrase-illustration>)/gi
const WORD_CARD_RE = /<word-card\s+([^/>]+?)\s*(?:\/>|><\/word-card>)/gi
const WORD_LIST_RE = /<word-list\s+words=["']([^"']+)["']\s*(?:\/>|><\/word-list>)/gi

type Token =
  | { kind: 'md'; text: string }
  | { kind: 'phrase'; id: string }
  | { kind: 'illustration'; id?: string; image?: string; phrase?: string; meaning?: string }
  | { kind: 'word'; word: string; senseIndex?: number }
  | { kind: 'wordlist'; words: string[] }

function tokenize(source: string): Token[] {
  const tokens: Token[] = []
  type Match =
    | { start: number; end: number; kind: 'phrase'; id: string }
    | { start: number; end: number; kind: 'illustration'; id?: string; image?: string; phrase?: string; meaning?: string }
    | { start: number; end: number; kind: 'word'; word: string; senseIndex?: number }
    | { start: number; end: number; kind: 'wordlist'; words: string[] }
  const matches: Match[] = []

  let m: RegExpExecArray | null
  PHRASE_CARD_RE.lastIndex = 0
  while ((m = PHRASE_CARD_RE.exec(source)) !== null) {
    matches.push({ start: m.index, end: m.index + m[0].length, kind: 'phrase', id: m[1] })
  }
  PHRASE_ILLUSTRATION_RE.lastIndex = 0
  while ((m = PHRASE_ILLUSTRATION_RE.exec(source)) !== null) {
    const attrs = m[1]
    const attr = (name: string) => new RegExp(`\\b${name}="([^"]*)"`, 'i').exec(attrs)?.[1]
    const image = attr('image')
    matches.push({
      start: m.index,
      end: m.index + m[0].length,
      kind: 'illustration',
      id: attr('id'),
      image: image && /^[a-z0-9-]+$/.test(image) ? image : undefined,
      phrase: attr('phrase'),
      meaning: attr('meaning'),
    })
  }
  WORD_CARD_RE.lastIndex = 0
  while ((m = WORD_CARD_RE.exec(source)) !== null) {
    const attrs = m[1]
    const wordMatch = /word=["']([^"']+)["']/i.exec(attrs)
    if (!wordMatch) continue
    const word = wordMatch[1].trim().toLowerCase()
    if (!word) continue
    const senseMatch = /sense=["']([^"']+)["']/i.exec(attrs)
    const senseNum = senseMatch ? Number.parseInt(senseMatch[1], 10) : NaN
    const senseIndex = Number.isFinite(senseNum) && senseNum >= 1 ? senseNum : undefined
    matches.push({ start: m.index, end: m.index + m[0].length, kind: 'word', word, senseIndex })
  }

  WORD_LIST_RE.lastIndex = 0
  while ((m = WORD_LIST_RE.exec(source)) !== null) {
    const words = m[1].split(',').map((w) => w.trim()).filter(Boolean)
    matches.push({ start: m.index, end: m.index + m[0].length, kind: 'wordlist', words })
  }

  matches.sort((a, b) => a.start - b.start)

  let cursor = 0
  for (const match of matches) {
    if (match.start > cursor) {
      tokens.push({ kind: 'md', text: source.slice(cursor, match.start) })
    }
    if (match.kind === 'phrase') {
      tokens.push({ kind: 'phrase', id: match.id })
    } else if (match.kind === 'illustration') {
      const { id, image, phrase, meaning } = match
      tokens.push({ kind: 'illustration', id, image, phrase, meaning })
    } else if (match.kind === 'wordlist') {
      tokens.push({ kind: 'wordlist', words: match.words })
    } else {
      tokens.push({ kind: 'word', word: match.word, senseIndex: match.senseIndex })
    }
    cursor = match.end
  }
  if (cursor < source.length) {
    tokens.push({ kind: 'md', text: source.slice(cursor) })
  }
  return tokens
}

// 「英文<改行>和訳」の形の段落は例文とみなして ExampleBlock に載せる。
// 記事側は普通に書くだけでよく、Markdown の書き方を変えずに見た目だけ切り替わる。
function splitByBreaks(children: ReactNode): ReactNode[][] {
  const lines: ReactNode[][] = [[]]
  Children.toArray(children).forEach((child) => {
    if (isValidElement(child) && child.type === 'br') {
      lines.push([])
      return
    }
    lines[lines.length - 1].push(child)
  })
  return lines.filter((line) => line.length > 0)
}

function firstText(nodes: ReactNode[]): string {
  const head = nodes[0]
  return typeof head === 'string' ? head.trim() : ''
}

function buildComponents(terms: string[]): Components {
  return {
  iframe: (props) => (
    <div className="not-prose my-6 aspect-video w-full overflow-hidden rounded-2xl border border-line">
      <iframe {...props} className="h-full w-full" />
    </div>
  ),
  p: ({ children }) => {
    const lines = splitByBreaks(children)
    // 2行以上あり、1行目が英文で始まるものだけを例文として扱う
    const isExample = lines.length >= 2 && /^["'(]?[A-Za-z]/.test(firstText(lines[0]))
    if (isExample) {
      return (
        <ExampleBlock
          terms={terms}
          lines={lines.map((line, i) => <Fragment key={i}>{line}</Fragment>)}
        />
      )
    }
    return <p>{children}</p>
  },
  // 練習問題などの番号付きリストも例なので、例文と同じ箱に載せる
  ol: ({ children }) => (
    <div className="not-prose my-4 rounded-2xl bg-gray-50 px-5 py-4">
      <ol className="list-decimal space-y-2 pl-6 text-base leading-relaxed text-gray-950 marker:text-gray-600">
        <HighlightedText terms={terms}>{children}</HighlightedText>
      </ol>
    </div>
  ),
  }
}

function MarkdownChunk({ text, terms }: { text: string; terms: string[] }) {
  if (!text.trim()) return null
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[rehypeRaw, rehypeSlug]}
      components={buildComponents(terms)}
    >
      {text}
    </ReactMarkdown>
  )
}

export default function BlogContent({ content, phraseMap, wordCardMap = {}, highlightTerms = [] }: Props) {
  const tokens = tokenize(content)
  // イラストのある表現だけを数え、チェキの傾きを左右交互にする
  const illustrationOf = (t: Token) => {
    if (t.kind !== 'phrase' && t.kind !== 'illustration') return null
    const card = t.id ? phraseMap[t.id] : undefined
    const src = t.kind === 'illustration' && t.image ? `/phrase-images/${t.image}.webp` : card?.illustrationSrc
    const phrase = (t.kind === 'illustration' && t.phrase) || card?.phrase
    if (!src || !phrase) return null
    return { src, phrase, meaningJa: (t.kind === 'illustration' && t.meaning) || card?.meaning_ja }
  }
  const illustrated = tokens.filter(illustrationOf)

  return (
    <>
      {tokens.map((t, i) => {
        if (t.kind === 'md') {
          return <MarkdownChunk key={`md-${i}`} text={t.text} terms={highlightTerms} />
        }
        if (t.kind === 'phrase' || t.kind === 'illustration') {
          const illustration = illustrationOf(t)
          const phrase = t.kind === 'phrase' ? phraseMap[t.id] : undefined
          return (
            <Fragment key={`${t.kind}-${i}`}>
              {illustration && <PhraseCheki {...illustration} index={illustrated.indexOf(t)} />}
              {phrase && <PhraseCardEmbed phrase={phrase} />}
            </Fragment>
          )
        }
        if (t.kind === 'wordlist') {
          return <WordCheckList key={`wl-${i}`} words={t.words} />
        }
        // t.kind === 'word'
        const dictionary = wordCardMap[t.word] ?? null
        return (
          <Fragment key={`wc-${i}-${t.word}-${t.senseIndex ?? ''}`}>
            <WordCardEmbed
              word={t.word}
              dictionary={dictionary}
              senseIndex={t.senseIndex}
            />
          </Fragment>
        )
      })}
    </>
  )
}
