import { MPEGDecoder } from 'mpg123-decoder'

// 読み上げ音声の「変なところで切れる」を機械で見つける（サーバー側だけで使う）。
// 10ms ごとの音量が一番大きいところより 34dB 以上小さい区間を無音とみなす。
// 0.16 秒未満は、子音の前で自然に息が止まる長さなので数えない。

const WINDOW_MS = 10
const SILENCE_DB = -34
/** 短い無音は、ここまで下がったものだけを切れ目とみなす。fifth の th のような弱い子音は -40〜-50dB で止まる */
const DEEP_SILENCE_DB = -50
const MIN_PAUSE_MS = 160
/** これ以上続く無音は、かすかな雑音が残っていて深く下がらなくても切れ目とみなす */
const LONG_PAUSE_MS = 200
/** 句読点の位置（文字数の割合）と切れ目の位置（時間の割合）のずれをここまで許す */
const PUNCTUATION_TOLERANCE = 0.2

export type Pause = { ms: number; position: number }

/** 文頭と文末を除いた、文の途中の無音。position は 0（声の始まり）〜1（声の終わり）。声が入っていなければ null */
export function findPauses(samples: Float32Array, sampleRate: number): Pause[] | null {
  const size = Math.round((sampleRate * WINDOW_MS) / 1000)
  const levels: number[] = []
  for (let i = 0; i + size <= samples.length; i += size) {
    let sum = 0
    for (let k = i; k < i + size; k++) sum += samples[k] * samples[k]
    levels.push(Math.sqrt(sum / size))
  }
  const peak = levels.reduce((max, v) => Math.max(max, v), 0)
  const threshold = peak * 10 ** (SILENCE_DB / 20)
  const deepThreshold = peak * 10 ** (DEEP_SILENCE_DB / 20)
  const voiced = levels.flatMap((level, i) => (level > 0 && level >= threshold ? [i] : []))
  if (voiced.length < 2) return null
  const first = voiced[0]
  const length = voiced[voiced.length - 1] - first
  return voiced.slice(1).flatMap((end, i) => {
    const start = voiced[i] + 1
    const ms = (end - start) * WINDOW_MS
    const stopped = levels.slice(start, end).some((level) => level <= deepThreshold)
    return ms >= LONG_PAUSE_MS || (ms >= MIN_PAUSE_MS && stopped) ? [{ ms, position: ((start + end) / 2 - first) / length }] : []
  })
}

/** 息をついてよい句読点の位置（0〜1）。3,500 や a.m. の途中の記号は含めない */
export function punctuationPositions(text: string): number[] {
  const trimmed = text.trim()
  return Array.from(trimmed.matchAll(/[,;:.?!—–]["'”’]?\s+(?=\S)/g), (m) => m.index / trimmed.length)
}

/** 句読点で説明できない切れ目の合計（ミリ秒）。0 なら合格。音として読めなければ null */
export async function unnaturalPauseMs(mp3: ArrayBuffer, text: string): Promise<number | null> {
  const decoder = new MPEGDecoder()
  try {
    await decoder.ready
    const { channelData, sampleRate, samplesDecoded } = decoder.decode(new Uint8Array(mp3))
    const pauses = samplesDecoded ? findPauses(channelData[0], sampleRate) : null
    if (!pauses) return null
    const marks = punctuationPositions(text)
    let total = 0
    // 句読点のところが一番長く空くので、長い順に近い句読点と組にし、余ったものを数える
    for (const pause of pauses.sort((a, b) => b.ms - a.ms)) {
      const i = marks.findIndex((mark) => Math.abs(mark - pause.position) <= PUNCTUATION_TOLERANCE)
      if (i >= 0) marks.splice(i, 1)
      else total += pause.ms
    }
    return total
  } finally {
    decoder.free()
  }
}
