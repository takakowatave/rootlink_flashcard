import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { SPEAKING_KEY_REGEX } from '@/lib/speaking'

// 瞬間英作文の 1 文の音声。作るのは Cloud Run の /audio/narration（管理者だけ、1 日の上限あり）。
// 作った URL は文に残し、同じ文で二度作らない。
// アプリでは Cookie にログイン状態が無いので、Bearer で受け取る。

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const VOICE = 'shimmer'
const INSTRUCTIONS = 'Speak in a clear, natural British English accent with standard Received Pronunciation. Natural conversational pace.'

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

  let audioUrl: unknown
  try {
    const res = await fetch(`${cloudrunUrl.replace(/\/$/, '')}/audio/narration`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: authorization },
      body: JSON.stringify({ text: row.example, voice: VOICE, instructions: INSTRUCTIONS, speed: 1 }),
    })
    const data = await res.json()
    if (!res.ok || !data?.ok) return fail(data?.reason ?? 'TTS_FAILED', res.ok ? 502 : res.status)
    audioUrl = data.audioUrl
  } catch (e) {
    console.error('瞬間英作文の音声の作成に失敗しました:', e)
    return fail('UPSTREAM_FETCH_FAILED', 502)
  }
  if (typeof audioUrl !== 'string') return fail('TTS_FAILED', 502)

  const { error: saveError } = await supabase.from('deck_words').update({ audio_url: audioUrl }).eq('id', row.id)
  if (saveError) console.error('瞬間英作文の音声 URL を保存できませんでした:', saveError.message)
  return NextResponse.json({ ok: true, audioUrl })
}
