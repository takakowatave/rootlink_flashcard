import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { SPEAKING_KEY_REGEX } from '@/lib/speaking'
import { unnaturalPauseMs } from '@/lib/audioPauses'

// 瞬間英作文の 1 文の音声。作るのは Cloud Run の /audio/narration（管理者だけ、1 日の上限あり）。
// 作った音声は切れ目を測り、変なところで切れていたら作り直す。URL は文に残し、同じ文で二度作らない。
// アプリでは Cookie にログイン状態が無いので、Bearer で受け取る。

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

const VOICE = 'shimmer'
const INSTRUCTIONS = [
  'Native British English speaker (Received Pronunciation).',
  'Read the sentence in one breath as a single smooth, connected phrase.',
  'Do not pause or break between words; pause only where there is a comma or full stop.',
  'Link words together and keep function words weak.',
  'Relaxed everyday conversational speed, not slow or careful.',
].join(' ')
// 1回目で合格するのは8割ほど。落ちたときは待ち時間を延ばさないよう3本まとめて作り直す
const ROUNDS = [1, 3]

// 同じ設定だと Cloud Run が前の音声を返すので、毎回、速さを聞き分けられないほど変える
const jitterSpeed = () => 1 + Math.floor(Math.random() * 100) / 10000

type Take = { audioUrl: string } | { reason: string; status: number }

const fail = (reason: string, status: number) => NextResponse.json({ ok: false, reason }, { status })

export async function POST(req: Request) {
  const authorization = req.headers.get('authorization')
  if (!authorization?.startsWith('Bearer ')) return fail('UNAUTHENTICATED', 401)

  const key = (await req.json().catch(() => null))?.key
  if (typeof key !== 'string' || !SPEAKING_KEY_REGEX.test(key)) return fail('BAD_REQUEST', 400)

  // 自分のデッキの行だけが RLS を通る
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { global: { headers: { Authorization: authorization } }, auth: { persistSession: false } },
  )
  const { data: row, error } = await supabase
    .from('deck_words')
    .select('id, example, audio_url')
    .eq('word', key)
    .limit(1)
    .maybeSingle()
  if (error) return fail('DB_ERROR', 500)
  if (!row?.example) return fail('NOT_FOUND', 404)
  if (row.audio_url) return NextResponse.json({ ok: true, audioUrl: row.audio_url })

  const cloudrunUrl = process.env.NEXT_PUBLIC_CLOUDRUN_API_URL
  if (!cloudrunUrl) return fail('MISCONFIGURED', 500)

  const makeTake = async (): Promise<Take> => {
    const res = await fetch(`${cloudrunUrl.replace(/\/$/, '')}/audio/narration`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: authorization },
      body: JSON.stringify({ text: row.example, voice: VOICE, instructions: INSTRUCTIONS, speed: jitterSpeed() }),
    })
    const data = await res.json()
    if (!res.ok || typeof data?.audioUrl !== 'string') {
      return { reason: data?.reason ?? 'TTS_FAILED', status: res.ok ? 502 : res.status }
    }
    const file = await fetch(data.audioUrl)
    const pause = file.ok ? await unnaturalPauseMs(await file.arrayBuffer(), row.example) : null
    if (pause === 0) return { audioUrl: data.audioUrl }
    console.warn('瞬間英作文の音声が不自然に切れたので使いません:', key, pause)
    return { reason: 'UNNATURAL_AUDIO', status: 502 }
  }

  let audioUrl: string | null = null
  let failure = { reason: 'TTS_FAILED', status: 502 }
  try {
    for (const count of ROUNDS) {
      const takes = await Promise.all(Array.from({ length: count }, makeTake))
      for (const take of takes) {
        if ('audioUrl' in take) audioUrl ??= take.audioUrl
        else failure = take
      }
      if (audioUrl || failure.reason !== 'UNNATURAL_AUDIO') break
    }
  } catch (e) {
    console.error('瞬間英作文の音声の作成に失敗しました:', e)
    return fail('UPSTREAM_FETCH_FAILED', 502)
  }
  // 切れた音声は保存も再生もしない
  if (!audioUrl) return fail(failure.reason, failure.status)

  const { error: saveError } = await supabase.from('deck_words').update({ audio_url: audioUrl }).eq('id', row.id)
  if (saveError) console.error('瞬間英作文の音声 URL を保存できませんでした:', saveError.message)
  return NextResponse.json({ ok: true, audioUrl })
}
