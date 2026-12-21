// 日本語訳のハイライト候補抽出。QuizSession / /phrases 検証で共有。
// meaning_ja から example_ja に出現する候補 (漢字塊・カタカナ・ひらがなオノマトペ・活用語幹) を返す。

const STOP = new Set([
  'している','された','されて','になる','という','ように','ことは','ことに','ことを','なった','なって','います','ました','ません',
])

function trimOkurigana(s: string): string {
  return s.replace(
    /(?:している|していない|されている|されていない|られている|られていない|ている|ていた|ていない|ました|ません|ます|だった|です|なきゃ|まま|だ|た|て|る|ない)+$/u,
    '',
  )
}

// 五段活用動詞の終止形末尾 (「手を引く」「水を飲む」等) を落として語幹を作る。
// trimOkurigana とは別経路: 文節 (「手を引く」) をそのまま保ちつつ、
// 「手を引」も候補に入れたいときだけ使う。
function trimTerminalVerb(s: string): string {
  // 末尾の 1 かな (う/く/ぐ/す/つ/ぬ/ぶ/む/る) を落とす。
  // 「〜する」の「する」も落とす (「撤退する」→「撤退」)。
  // ただし「〜る」は trimOkurigana で既に落ちているので重複は無害。
  if (/する$/u.test(s)) return s.slice(0, -2)
  if (/[うくぐすつぬぶむる]$/u.test(s)) return s.slice(0, -1)
  return s
}

// 動詞/形容詞の活用末尾として「立つ」「使える」のような <kanji>+<kana> 片を候補に加える。
// 「役に立つ」の meaning_ja は句点で割れずそのまま入ってくるので base/stems では捕まらない。
// 助詞 (に/を/は/が/で/と/も/や/へ/の) で始まる kana 片は除外して誤マッチを避ける。
const PARTICLES = new Set(['の','を','に','は','が','で','と','も','や','へ'])
function kanjiKanaChunks(meaning: string): string[] {
  const out: string[] = []
  for (let i = 0; i < meaning.length; i++) {
    if (!/\p{Script=Han}/u.test(meaning[i])) continue
    // この kanji から先に続く kanji をまとめる
    let j = i + 1
    while (j < meaning.length && /\p{Script=Han}/u.test(meaning[j])) j++
    const kanji = meaning.slice(i, j)
    // 続く kana を 1〜3 文字拾う (助詞始まりは除外)
    const first = meaning[j]
    if (!first || !/[ぁ-ゟー]/.test(first) || PARTICLES.has(first)) { i = j - 1; continue }
    out.push(kanji + first)
    const second = meaning[j + 1]
    if (second && /[ぁ-ゟー]/.test(second)) out.push(kanji + first + second)
    const third = meaning[j + 2]
    if (second && third && /[ぁ-ゟー]/.test(third)) out.push(kanji + first + second + third)
    i = j - 1
  }
  return out
}

const HIRA_GODAN: Array<{ base: string; past: string[] }> = [
  { base: 'わいうえお', past: ['った', 'って'] }, { base: 'かきくけこ', past: ['いた', 'いて'] },
  { base: 'がぎぐげご', past: ['いだ', 'いで'] }, { base: 'さしすせそ', past: ['した', 'して'] },
  { base: 'たちつてと', past: ['った', 'って'] }, { base: 'ばびぶべぼ', past: ['んだ', 'んで'] },
  { base: 'まみむめも', past: ['んだ', 'んで'] }, { base: 'らりるれろ', past: ['った', 'って'] },
]

/** meaning_ja に対して ja に含まれる候補のリストを長さ降順で返す */
export function jaHighlightMatches(meaning: string, ja: string): string[] {
  if (!meaning) return []
  const base = meaning.split(/[のをにはがでともやへ、。・〜…\s（）「」？！]+/).filter(s => s.length >= 2)
  // 句読点だけで split した「文節」。助詞を含むフレーズ (「手を引く」「気を遣う」) を
  // 1 つの候補として残す。活用末尾を trim した stem (「手を引」) も入れて
  // example_ja の活用形「手を引きました」等に先頭一致させる。
  const clauseChunks = meaning
    .split(/[、。・〜…\s（）「」？！]+/)
    .map(s => s.trim())
    .filter(s => s.length >= 2 && /\p{Script=Han}/u.test(s))
  // 文節の活用末尾を 2 段階で削る: 「手を引く」→「手を引」(終止形 く を落とす) /
  // 「撤退する」→「撤退」(する を落とす) → example の「手を引きました」「撤退した」に先頭一致
  const clauseStems = clauseChunks
    .flatMap(c => [trimOkurigana(c), trimTerminalVerb(trimOkurigana(c))])
    .filter(s => s.length >= 2)
  const kanjiChunks = meaning.match(/\p{Script=Han}{2,}/gu) ?? []
  const katakanaChunks = meaning.match(/[゠-ヿー]{2,}/gu) ?? []
  const hiraganaRaw = meaning.match(/[぀-ゟー]{3,}/gu) ?? []
  // ひらがなだけの言い方（へとへとで、ぐずぐずする、ふりをする）も、末尾の助詞・活用を落とした形で探す
  const hiraganaChunks = hiraganaRaw.flatMap(h => {
    const strip = (x: string) => x.replace(/^[をがに]/u, '').replace(/[をにがはでともへの]$/u, '')
    const t = trimOkurigana(strip(h))
    // 形容詞（うれしい → うれしかった、なれなれしい → なれなれしく）は語幹も入れる
    const adj = /[^い]い$/u.test(h) && h.length >= 4 ? ['かった', 'くて', 'く', 'さ'].map(x => h.slice(0, -1) + x) : []
    // ひらがなだけの五段動詞（さぼる → さぼった、つるむ → つるんで、ぼやく → ぼやいて）は活用形も入れる
    const sh = strip(h)
    const tail = h.replace(/^を/u, '').replace(/[をにがはでともへの]$/u, '')
    const verb: string[] = []
    for (const v of new Set([sh, tail])) {
      if (v.length < 3) continue
      const row = HIRA_GODAN.find(r => r.base.includes(v.slice(-1)))
      if (row) verb.push(...row.base.split('').map(x => v.slice(0, -1) + x), ...row.past.map(x => v.slice(0, -1) + x))
      // 一段動詞（やめる → やめて、はめる → はめられ）
      if (/[えけげせてねべめれいきぎしちにびみり]る$/u.test(v)) {
        verb.push(...['て', 'た', 'ない', 'られ', 'させ'].map(x => v.slice(0, -1) + x))
      }
    }
    return [h, sh, t, strip(trimTerminalVerb(t)), ...adj, ...verb]
  })
  // 「よし」「おい」のように、読点で区切った 1 項目がひらがな 2 字だけのときはその項目も候補にする
  const shortItems = meaning.split(/[、。／〜\s（）「」？！]+/u).filter(x => /^[぀-ゟ]{2}$/u.test(x) && !['ない', 'する', 'いる', 'なる'].includes(x))
  const singleKanji = meaning.match(/\p{Script=Han}/gu) ?? []
  const stems = base.map(trimOkurigana).filter(s => s.length >= 1)
  const verbSpans = kanjiKanaChunks(meaning)

  const candidates = Array.from(new Set([
    // 長い塊 (文節) を先に入れて、長さ降順ソート後に優先マッチさせる
    ...clauseChunks, ...clauseStems,
    ...base, ...stems, ...kanjiChunks, ...katakanaChunks, ...hiraganaChunks, ...verbSpans, ...singleKanji, ...shortItems,
  ]))
    .filter(c => {
      if (STOP.has(c)) return false
      if (shortItems.includes(c)) return true
      if (c.length === 1 && /\p{Script=Han}/u.test(c)) return true
      if (c.length >= 2 && /\p{Script=Han}/u.test(c)) return true
      if (c.length >= 2 && /^[゠-ヿー]+$/u.test(c)) return true
      if (c.length >= 3 && /^[぀-ゟー]+$/u.test(c)) return true
      return false
    })
    .sort((a, b) => b.length - a.length)

  return candidates.filter(c => ja.includes(c))
}

// ─── 和訳中の強調範囲 ─────────────────────────────────────────────────────────
// jaHighlightMatches の候補をそのまま光らせると、「【役】に【立つ】」「【急】いで」「や【めさせ】た」
// 「個【人】情報」のように細切れ・語の途中・無関係な漢字 1 字が光っていた。
// ここでは候補の一致位置を文字単位で集めてから、
//   1. meaning と同じ並びのかなを左右に伸ばす（や|めさせ → やめさせ）
//   2. 五段動詞の活用（急ぐ → 急いで、取る → 取ろう、出す → 出した）まで伸ばす
//   3. 間が meaning に含まれるかな 2 字以内なら 1 つにつなぐ（役|に|立つ → 役に立つ）
//   4. 熟語の中の漢字 1 字だけの一致は捨てる（個人 の 人）
// をして、[start, end) の範囲の配列を返す。
const GODAN_ROWS: Array<{ base: string; extra: string }> = [
  { base: 'わいうえお', extra: 'っ' }, { base: 'かきくけこ', extra: 'いっ' }, { base: 'がぎぐげご', extra: 'い' },
  { base: 'さしすせそ', extra: '' }, { base: 'たちつてと', extra: 'っ' }, { base: 'なにぬねの', extra: 'ん' },
  { base: 'ばびぶべぼ', extra: 'ん' }, { base: 'まみむめも', extra: 'ん' }, { base: 'らりるれろ', extra: 'っ' },
]
const EDGE_PARTICLES = 'はをにがでともへのて'
const TAIL_PARTICLES = 'はをにがでともへの'
const isKana = (c: string | undefined) => !!c && /[ぁ-ゟー]/.test(c)
const isHan = (c: string | undefined) => !!c && /\p{Script=Han}/u.test(c)
const isContent = (c: string | undefined) => !!c && /[\p{Script=Han}゠-ヿ0-9０-９]/u.test(c)

export function jaHighlightRanges(meaning: string, ja: string): Array<[number, number]> {
  // 熟語の一部だけが和訳に出ることがある（不法侵入 → 住居侵入）ので、漢字列の 2 字以上の部分も候補にする
  const kanjiSubs: string[] = []
  for (const run of meaning.match(/\p{Script=Han}{3,}/gu) ?? []) {
    // 後ろ側だけ（不法侵入 → 侵入）。前側（一人前 → 一人）は別の語に当たりやすい
    for (let a = 1; a <= run.length - 2; a++) kanjiSubs.push(run.slice(a))
  }
  const cands = Array.from(new Set([...jaHighlightMatches(meaning, ja), ...kanjiSubs.filter(k => ja.includes(k))]))
    .sort((a, b) => b.length - a.length)
    .filter(c => !JA_RANGE_STOP.has(c))
    // 漢字 1 字の候補は、meaning の中で単独で立っている字（急ぐ の 急、実を言う の 実）だけ使う。
    // 熟語の一部（お菓子 の 子、朝食 の 朝、電飾 の 飾）は和訳の無関係な字に当たるので使わない。
    .filter(c => !(c.length === 1 && isHan(c) && !standaloneKanji(meaning, c)))
  const ranges: Array<[number, number]> = []
  for (const c of cands) {
    const k0 = meaning.indexOf(c)
    let from = 0
    for (;;) {
      const s0 = ja.indexOf(c, from)
      if (s0 < 0) break
      from = s0 + 1
      let s = s0
      let e = s0 + c.length
      if (k0 >= 0) {
        let k = k0
        while (s > 0 && k > 0 && isKana(ja[s - 1]) && ja[s - 1] === meaning[k - 1]) { s--; k-- }
        // 語の途中で止まったら、手前が語の切れ目（句読点・助詞など）になる位置まで戻す（「こ|れ以上」→「以上」）
        if (s < s0) {
          const atBoundary = (t: number) => !isHan(ja[t - 1]) && !(isKana(ja[t - 1]) && !EDGE_PARTICLES.includes(ja[t - 1]))
          let t = s
          while (t < s0 && !atBoundary(t)) t++
          s = t
        }
        let k2 = k0 + c.length
        while (e < ja.length && k2 < meaning.length && isKana(ja[e]) && ja[e] === meaning[k2]) { e++; k2++ }
        // 五段動詞の活用: meaning 側と同じ行のかなに変わっていたら 1 字伸ばす
        // （急ぐ→急い(で)、許さない→許し(ません)、取る→取ろ(う)、出す→出し(た)）
        const mk = meaning[k2] ?? '#'
        // 知って→知ら、走って→走ら（っ は う・つ・る のどれか）／遅い→遅く（形容詞）
        const rowChars = mk === 'っ' ? 'わいうえおたちつてとらりるれろ'
          : mk === 'い' ? 'わいうえおっくかけ'
          : (() => { const r = GODAN_ROWS.find(r => r.base.includes(mk)); return r ? r.base + r.extra : '' })()
        if (rowChars && isHan(ja[e - 1]) && isKana(ja[e]) && ja[e] !== mk && rowChars.includes(ja[e])) {
          const changed = ja[e]
          e++
          // 急いで / 取った / 読んだ / 出した のように音便・連用形のあとの て・で・た・だ まで含める
          if ('いっんし'.includes(changed) && 'てでただ'.includes(ja[e] ?? '')) e++
        }
      }
      // 端の助詞は光らせない（【は許】→【許】、【こっちに】→【こっち】）
      // 助詞かどうかは隣が漢字・カタカナかで判断する（「を振り切った」の を は落とし、「できることなら」の で は残す）
      // 左右に伸ばして付いた助詞も落とす（「のはもったいない」→「もったいない」。「もっ」の も は残す）
      while (e - s > 1 && EDGE_PARTICLES.includes(ja[s]) && (isContent(ja[s + 1]) || (s < s0 && !'っゃゅょ'.includes(ja[s + 1] ?? '')))) s++
      while (e - s > 1 && TAIL_PARTICLES.includes(ja[e - 1]) && isContent(ja[e - 2])) e--
      ranges.push([s, e])
    }
  }
  // 熟語の途中で切れる漢字 1 字だけの一致は、つなぐ前に捨てる（「大きな|大岩」が「大きな大」とつながらないように）。
  // 隣の漢字もほかの一致で光る場合（賠償|金、定|足|数）は熟語ごと光るので残す
  const covered = new Set<number>()
  for (const [s, e] of ranges) for (let i = s; i < e; i++) covered.add(i)
  const cutsCompound = (i: number) => isHan(ja[i]) && !covered.has(i)
  const solo = ranges.filter(([s, e]) => !(e - s === 1 && isHan(ja[s]) && (cutsCompound(s - 1) || cutsCompound(s + 1))))
  solo.sort((a, b) => a[0] - b[0])
  const meaningChars = new Set(Array.from(meaning))
  const merged: Array<[number, number]> = []
  for (const r of solo) {
    const last = merged[merged.length - 1]
    if (last) {
      const gap = ja.slice(last[1], r[0])
      const bridge = r[0] <= last[1]
        || (gap.length <= 2 && Array.from(gap).every(ch => isKana(ch) && meaningChars.has(ch)))
      if (bridge) { last[1] = Math.max(last[1], r[1]); continue }
    }
    merged.push([r[0], r[1]])
  }
  const kept = merged.filter(([s, e]) => !(e - s === 1 && isHan(ja[s]) && (isHan(ja[s - 1]) || isHan(ja[s + 1]))))
  // ほかに 2 字以上の一致があれば、漢字 1 字だけの一致はおまけなので出さない（「私の思い違い…、【私】たち」）
  const result = kept.some(([s, e]) => e - s >= 2) ? kept.filter(([s, e]) => e - s >= 2) : kept
  return result.length > 0 ? result : longestItemOverlap(meaning, ja)
}

// どの候補も当たらなかったときの最後の手段。meaning の各項目（〜・括弧書きを除く）と和訳の
// 最長共通部分を光らせる（「〜したらただじゃすまない」→「ただじゃすまない」、「こうするしかない」→「しかない」）。
// かなだけなら 3 字以上、漢字を含めば 2 字以上。
function longestItemOverlap(meaning: string, ja: string): Array<[number, number]> {
  const items = meaning.replace(/（[^）]*）/gu, '、').split(/[、。／・\s「」？！]+/u)
    .map(x => x.replace(/^[〜～]/u, '').replace(/[〜～]/gu, '、')).flatMap(x => x.split('、')).filter(Boolean)
  let best: [number, number] = [0, 0]
  for (const it of items) {
    for (let i = 0; i < it.length; i++) {
      for (let j = it.length; j > i + 1 && j - i > best[1] - best[0]; j--) {
        const sub = it.slice(i, j)
        const ok = /\p{Script=Han}/u.test(sub) ? sub.length >= 2 : sub.length >= 3
        if (!ok || JA_RANGE_STOP.has(sub)) continue
        const at = ja.indexOf(sub)
        if (at >= 0) { best = [at, at + sub.length]; break }
      }
    }
  }
  if (best[1] - best[0] === 0) {
    // 漢字 1 字の訳語（腺・根・局・船・階）が和訳では熟語の中にあるとき（甲状腺・平方根・統計局・漁船・最上階）、
    // ひらがな 2 字の副詞（ほぼ・よく・ただ）のときは、それをそのまま光らせる
    for (const it of items) {
      const core = it.replace(/[のなに]$/u, '')
      const ok = (core.length === 1 && isHan(core)) || (/^[ぁ-ゟ]{2}$/u.test(core) && !['ない', 'する', 'いる', 'なる', 'ある'].includes(core))
      if (!ok || JA_RANGE_STOP.has(core)) continue
      const at = ja.indexOf(core)
      if (at >= 0) return [[at, at + core.length]]
    }
    return []
  }
  let [s, e] = best
  while (e - s > 1 && EDGE_PARTICLES.includes(ja[s]) && isContent(ja[s + 1])) s++
  while (e - s > 1 && TAIL_PARTICLES.includes(ja[e - 1])) e--
  return [[s, e]]
}

function standaloneKanji(meaning: string, k: string): boolean {
  for (let i = meaning.indexOf(k); i >= 0; i = meaning.indexOf(k, i + 1)) {
    if (!isHan(meaning[i - 1]) && !isHan(meaning[i + 1])) return true
  }
  return false
}

// 文法語だけの一致は光らせない（「危うく〜ところ【だった】」）
const JA_RANGE_STOP = new Set(['だった', 'でした', 'ました', 'です'])

// データ側で指定した強調部分（senses[].example_ja_highlight）を和訳の中で前から順に探す。
// 1 つでも見つからなければ null（推定に任せる）。
export function explicitJaRanges(ja: string, segments: string[] | null | undefined): Array<[number, number]> | null {
  if (!segments || segments.length === 0) return null
  const out: Array<[number, number]> = []
  let from = 0
  for (const seg of segments) {
    if (!seg) return null
    const at = ja.indexOf(seg, from)
    if (at < 0) return null
    out.push([at, at + seg.length])
    from = at + seg.length
  }
  return out
}

// 和訳を [テキスト, 強調するか] の並びに分ける。描画側はこれを span に変えるだけでよい。
// explicit（データで指定した強調部分）があればそれを使い、無いか合わなければ meaning から推定する。
export function splitJaHighlight(meaning: string, ja: string, explicit?: string[] | null): Array<[string, boolean]> {
  const out: Array<[string, boolean]> = []
  let pos = 0
  for (const [s, e] of explicitJaRanges(ja, explicit) ?? jaHighlightRanges(meaning, ja)) {
    if (s > pos) out.push([ja.slice(pos, s), false])
    out.push([ja.slice(s, e), true])
    pos = e
  }
  if (pos < ja.length) out.push([ja.slice(pos), false])
  return out
}
