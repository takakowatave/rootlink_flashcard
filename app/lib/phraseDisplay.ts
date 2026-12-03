export function stripPhraseParens(phrase: string): string {
  return phrase.replace(/\s*\([^)]*\)\s*$/, '').trim()
}

// 学習者向け表示用: 辞書 slot (sth/sb/one's) を ~ (単一) / A・B・C... (複数) に置換
export function displayPhrase(phrase: string): string {
  const stripped = stripPhraseParens(phrase)
  const slotRegex = /\b(?:one's|sth|sb)\b/gi
  const matchCount = (stripped.match(slotRegex) ?? []).length
  if (matchCount <= 1) return stripped.replace(slotRegex, '~')
  const labels = ['A', 'B', 'C', 'D']
  let i = 0
  return stripped.replace(slotRegex, () => labels[i++] ?? '~')
}

// 例文の強調用に、phrase から目的語スロット（someone / something / one's など）を外した形を返す
// 例: 'could do with something' -> 'could do with'。スロットが途中にある場合は先頭側だけを返す
const SLOT_WORDS = new Set(['someone', "someone's", 'something', "one's", 'oneself', 'sb', 'sth', 'doing'])
export function phraseHighlightTerm(phrase: string): string {
  const words = stripPhraseParens(phrase).split(/\s+/).filter(Boolean)
  const cut = words.findIndex(w => SLOT_WORDS.has(w.toLowerCase()))
  const head = cut < 0 ? words : words.slice(0, cut)
  return head.join(' ')
}

// 例文の強調用に、phrase をスロット語（someone / somebody / something / one's / sb / sth / doing / oneself）
// で分割した非スロット部分の配列を返す。クイズ / フレーズ詳細 / 検品ツールで共用する。
// 例: "can't stress something enough" -> ["can't stress", "enough"]
// 例: "take one's time"               -> ["take", "time"]
// 例: "put on"                        -> ["put on"]
// 例文側でスロット語が別の節に置き換わっていても、残った部分がそれぞれ個別に強調される。
const SLOT_PATTERN = /\b(?:someone(?:'s)?|somebody(?:'s)?|something|one's|oneself|sb(?:'s)?|sth|doing)\b/gi
export function phraseHighlightTerms(phrase: string): string[] {
  const stripped = stripPhraseParens(phrase)
  return stripped
    .split(SLOT_PATTERN)
    .map(s => s.trim())
    .filter(Boolean)
}

// 例文の中で phrase を 1 つの連続スパンとして強調するための正規表現 (本体のみ)。
// 以下の実データバリエーションに追従する (全 927 件検証で 99.4% カバー):
//   - slot filler: 「more than my job's worth」(my) を間に挟んでも途切れずマッチ
//   - be の活用: 「be opposed to」→「are opposed to / was opposed to / 'm not opposed to」
//   - 動詞の活用: 「get worse」→「getting worse」/「keep」→「kept」
//   - 不規則動詞 50 語超: come/came, go/went, find/found, break/broke, keep/kept 等
//   - 冠詞揺らぎ: 「a piece」→「one piece」, 「a round」→「a second round」
//   - 代名詞揺らぎ: 「your head」→「his head」
//   - 名詞複数: 「ray」→「rays」/「surgery」→「surgeries」
//   - 分離型句動詞: 「look up」が「look it up」でも、スロット省略「look up」でもマッチ
//   - 末尾の "do" プレースホルダ: 「agree to do」→「agreed to help」(「do」は無視)
// 戻り値は RegExp のソース文字列 (呼び出し側で g/i フラグを付与)。
const IRREGULAR_VERBS: Record<string, string[]> = {
  be:['am','is','are','was','were','been','being',"'m","'re","'s"],
  break:['broke','broken','breaks','breaking'],bring:['brought','brings','bringing'],buy:['bought','buys','buying'],
  come:['came','comes','coming'],do:['did','done','does','doing'],draw:['drew','drawn','draws','drawing'],
  drive:['drove','driven','drives','driving'],eat:['ate','eaten','eats','eating'],fall:['fell','fallen','falls','falling'],
  feel:['felt','feels','feeling'],find:['found','finds','finding'],forget:['forgot','forgotten','forgets','forgetting'],
  get:['got','gotten','gets','getting'],give:['gave','given','gives','giving'],go:['went','gone','goes','going'],
  have:['had','has','having',"'ve","'d"],hold:['held','holds','holding'],keep:['kept','keeps','keeping'],
  know:['knew','known','knows','knowing'],leave:['left','leaves','leaving'],let:['lets','letting'],
  lose:['lost','loses','losing'],make:['made','makes','making'],mean:['meant','means','meaning'],
  meet:['met','meets','meeting'],pay:['paid','pays','paying'],put:['puts','putting'],read:['reads','reading'],
  run:['ran','runs','running'],say:['said','says','saying'],see:['saw','seen','sees','seeing'],
  send:['sent','sends','sending'],set:['sets','setting'],show:['showed','shown','shows','showing'],
  sit:['sat','sits','sitting'],sleep:['slept','sleeps','sleeping'],speak:['spoke','spoken','speaks','speaking'],
  spend:['spent','spends','spending'],stand:['stood','stands','standing'],take:['took','taken','takes','taking'],
  teach:['taught','teaches','teaching'],tell:['told','tells','telling'],think:['thought','thinks','thinking'],
  understand:['understood','understands','understanding'],write:['wrote','written','writes','writing'],
  cost:['costs','costing'],cut:['cuts','cutting'],hit:['hits','hitting'],hurt:['hurts','hurting'],
  quit:['quits','quitting'],shut:['shuts','shutting'],burst:['bursts','bursting'],cast:['casts','casting'],
  rise:['rose','risen','rises','rising'],arise:['arose','arisen','arises','arising'],ride:['rode','ridden','rides','riding'],
  win:['won','wins','winning'],begin:['began','begun','begins','beginning'],swim:['swam','swum','swims','swimming'],
  sing:['sang','sung','sings','singing'],ring:['rang','rung','rings','ringing'],
  blow:['blew','blown','blows','blowing'],grow:['grew','grown','grows','growing'],throw:['threw','thrown','throws','throwing'],
  fly:['flew','flown','flies','flying'],swear:['swore','sworn','swears','swearing'],wear:['wore','worn','wears','wearing'],
  tear:['tore','torn','tears','tearing'],bear:['bore','born','borne','bears','bearing'],
  choose:['chose','chosen','chooses','choosing'],freeze:['froze','frozen','freezes','freezing'],
  steal:['stole','stolen','steals','stealing'],strike:['struck','stricken','strikes','striking'],
  build:['built','builds','building'],burn:['burnt','burned','burns','burning'],
  bite:['bit','bitten','bites','biting'],hide:['hid','hidden','hides','hiding'],
  shoot:['shot','shoots','shooting'],shake:['shook','shaken','shakes','shaking'],
  lie:['lay','lain','lies','lying'],lay:['laid','lays','laying'],
  bend:['bent','bends','bending'],lend:['lent','lends','lending'],
  wind:['wound','winds','winding'],bind:['bound','binds','binding'],grind:['ground','grinds','grinding'],
  catch:['caught','catches','catching'],fight:['fought','fights','fighting'],seek:['sought','seeks','seeking'],
  can:['could'],will:['would'],shall:['should'],
}

const ARTICLES = `(?:a|an|the|one|any|some|another|that|this)`
const POSSESSIVES = `(?:my|your|his|her|their|our|its)`

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function verbStem(word: string): string {
  const esc = escapeRe(word)
  const irr = IRREGULAR_VERBS[word.toLowerCase()]
  if (irr) return `(?:${[word.toLowerCase(), ...irr].map(escapeRe).join('|')})`
  if (/[^aeiou]y$/i.test(word)) {
    const stem = escapeRe(word.slice(0, -1))
    return `(?:${esc}|${stem}ied|${stem}ies|${stem}ying)`
  }
  if (/e$/i.test(word)) {
    const stem = escapeRe(word.slice(0, -1))
    return `(?:${esc}|${esc}s|${esc}d|${stem}ing|${stem}ed)`
  }
  return `${esc}[a-z]{0,4}`
}

function nounPlural(word: string): string {
  const esc = escapeRe(word)
  if (/[^aeiou]y$/i.test(word)) {
    const stem = escapeRe(word.slice(0, -1))
    return `(?:${esc}|${stem}ies)`
  }
  if (/(s|sh|ch|x|z)$/i.test(word)) return `(?:${esc}|${esc}es)`
  return `${esc}s?`
}

function phraseWordPattern(word: string, isFirst: boolean, isLast: boolean): string {
  const lower = word.toLowerCase()
  if (lower === 'a' || lower === 'an') return ARTICLES
  if (['my','your','his','her','their','our','its'].includes(lower)) return POSSESSIVES
  if (lower === 'be') return `(?:${['be', ...IRREGULAR_VERBS.be].map(escapeRe).join('|')})`
  if (!isFirst && IRREGULAR_VERBS[lower]) {
    return `(?:${[lower, ...IRREGULAR_VERBS[lower]].map(escapeRe).join('|')})`
  }
  if (isFirst) return verbStem(word)
  if (isLast) return nounPlural(word)
  return escapeRe(word)
}

const PHRASE_SLOT_PATTERN = /\b(?:someone(?:'s)?|somebody(?:'s)?|something|one's|oneself|sb(?:'s)?|sth|doing)\b(?:\/\w+)?/gi

export function buildPhraseSpanRegex(phrase: string): string {
  const stripped = stripPhraseParens(phrase)
  const parts0 = stripped.split(PHRASE_SLOT_PATTERN).map(p => p.trim()).filter(Boolean)
  // 末尾の "do" (「agree to do」等の不定詞プレースホルダ) を落とす
  const parts = parts0.map(p => p.replace(/\s+do\s*$/, '').trim()).filter(Boolean)
  if (parts.length === 0) return '(?!)'
  const FILLER = "[\\w'\\-]+(?:\\s+[\\w'\\-]+){0,2}"
  const partPatterns = parts.map((part, pIdx) => {
    const words = part.split(/\s+/)
    const wordPats = words.map((w, wIdx) => phraseWordPattern(
      w,
      pIdx === 0 && wIdx === 0,
      pIdx === parts.length - 1 && wIdx === words.length - 1,
    ))
    // 同じ part 内の単語間に副詞フィラー 0-3 語を許容
    return wordPats.reduce((acc, pat, i) => i === 0 ? pat : `${acc}(?:\\s+[\\w'\\-]+){0,3}\\s+${pat}`, '')
  })
  // スロット位置は 0〜3 語の filler を許容 (省略も OK)
  const SLOT_SEP = `(?:\\s+${FILLER})?\\s+`
  return `\\b${partPatterns.join(SLOT_SEP)}\\b`
}

// ─── 例文中の表現の位置を 1 か所だけ特定する ─────────────────────────────────
// buildPhraseSpanRegex は 1 本の正規表現で書いているため、
//   - 語間の副詞フィラーが貪欲に伸びて余計な語まで光る（「loads of photos of」「That article is a load of…」）
//   - 同じ語が先に出てくるとそこが光る（「Don't be nervous … just be yourself」で最初の be が光る）
//   - 「not」が「don't」に、「oneself」が「yourself」に、末尾の「do」が落ちて一致しない
// といったずれが熟語で起きていた。ここでは例文を単語トークンに分け、表現の各語を順番に
// 照合して「余計な語が最も少ない一致」を 1 つだけ選ぶ。戻り値は例文中の文字位置 [start, end)。

type Tok = { norm: string; start: number; end: number; nt?: { start: number; end: number } }
type El =
  | { kind: 'lit'; forms: Set<string> }
  | { kind: 'any' }   // someone / something / doing / to do の do など（中身は何語でもよい）
  | { kind: 'poss' }  // one's / someone's（my / his / her / Tom's / a designer's など）
  | { kind: 'refl' }  // oneself（myself / yourself / themselves など）

const POSS_WORDS = ['my', 'your', 'his', 'her', 'its', 'our', 'their']
const REFL_WORDS = ['myself', 'yourself', 'himself', 'herself', 'itself', 'ourselves', 'yourselves', 'themselves', 'oneself']
const OBJ_WORDS = ['me', 'you', 'him', 'her', 'it', 'us', 'them']
const ARTICLE_WORDS = ['a', 'an', 'the', 'one', 'any', 'some', 'another']
// n't を切り離したあとの語幹の揺れ（can't → ca + n't, won't → wo + n't）
const NT_BASE: Record<string, string> = { ca: 'can', wo: 'will', sha: 'shall', ai: 'be' }
const CLITIC_LEMMA: Record<string, string[]> = {
  be: ["'m", "'re", "'s"], have: ["'ve", "'d", "'s"], will: ["'ll"], would: ["'d"], not: ["n't"],
  "'s": ['is', 'has'], "'re": ['are'], "'m": ['am'], "'ve": ['have'], "'ll": ['will'], "'d": ['would', 'had'], "n't": ['not'],
}

function tokenize(text: string): Tok[] {
  const norm = text.toLowerCase().replace(/[‘’]/g, "'")
  const out: Tok[] = []
  const re = /[a-z0-9]+(?:['\-][a-z0-9]+)*/g
  let m: RegExpExecArray | null
  while ((m = re.exec(norm))) {
    const w = m[0]
    const s = m.index
    const nt = w.length > 3 && w.endsWith("n't") ? w.length - 3 : -1
    const cl = nt < 0 ? w.match(/^(.+)('(?:s|re|ve|m|ll|d))$/) : null
    if (nt > 0) {
      const base = w.slice(0, nt)
      // don't / can't は強調するとき語の途中で切らないよう、語全体の位置も持たせる
      const whole = { start: s, end: s + w.length }
      out.push({ norm: NT_BASE[base] ?? base, start: s, end: s + nt, nt: whole })
      out.push({ norm: "n't", start: s + nt, end: s + w.length, nt: whole })
    } else if (cl) {
      out.push({ norm: cl[1], start: s, end: s + cl[1].length })
      out.push({ norm: cl[2], start: s + cl[1].length, end: s + w.length })
    } else {
      out.push({ norm: w, start: s, end: s + w.length })
    }
  }
  return out
}

// IRREGULAR_VERBS に無い不規則変化（findPhraseSpan 専用）
const EXTRA_FORMS: Record<string, string[]> = {
  go: ['been'], hang: ['hung'], stick: ['stuck'], dig: ['dug'], sting: ['stung'], swing: ['swung'], spin: ['spun'],
  feed: ['fed'], lead: ['led'], light: ['lit'], slide: ['slid'], spit: ['spat'], hear: ['heard'], sell: ['sold'],
  flee: ['fled'], creep: ['crept'], sweep: ['swept'], weep: ['wept'], wake: ['woke', 'woken'], shine: ['shone'],
  sink: ['sank', 'sunk'], drink: ['drank', 'drunk'], stink: ['stank', 'stunk'], forgive: ['forgave', 'forgiven'],
  hurt: ['hurt'], dream: ['dreamt'], learn: ['learnt'], spell: ['spelt'], smell: ['smelt'], spill: ['spilt'], spoil: ['spoilt'],
  deal: ['dealt'], kneel: ['knelt'], leap: ['leapt'], lean: ['leant'], mislead: ['misled'], undo: ['undid', 'undone'],
}

function wordForms(word: string): Set<string> {
  const w = word.toLowerCase()
  const forms = new Set<string>([w])
  // 見出しが三単現（the penny drops）のときは原形からの活用（dropped）も許す
  if (/^[a-z]{3,}[^s]s$/.test(w)) wordForms(w.slice(0, -1)).forEach(f => forms.add(f))
  if (ARTICLE_WORDS.includes(w) && (w === 'a' || w === 'an')) ARTICLE_WORDS.forEach(f => forms.add(f))
  if (POSS_WORDS.includes(w)) POSS_WORDS.forEach(f => forms.add(f))
  if (w === 'be') ['be', ...IRREGULAR_VERBS.be].forEach(f => forms.add(f))
  ;(CLITIC_LEMMA[w] ?? []).forEach(f => forms.add(f))
  ;(IRREGULAR_VERBS[w] ?? []).forEach(f => forms.add(f))
  ;(EXTRA_FORMS[w] ?? []).forEach(f => forms.add(f))
  if (/^[a-z][a-z\-]+$/.test(w)) {
    forms.add(w + 's'); forms.add(w + 'es'); forms.add(w + 'ed'); forms.add(w + 'd'); forms.add(w + 'ing')
    if (/[^aeiou]y$/.test(w)) { const st = w.slice(0, -1); forms.add(st + 'ies'); forms.add(st + 'ied') }
    if (/e$/.test(w)) forms.add(w.slice(0, -1) + 'ing')
    if (/[^aeiou][aeiou][bdgklmnprt]$/.test(w)) { const last = w.slice(-1); forms.add(w + last + 'ed'); forms.add(w + last + 'ing') }
  }
  return forms
}

function phraseElements(phrase: string): El[] {
  const src = stripPhraseParens(phrase).replace(/\([^)]*\)/g, ' something ').replace(/\b(someone|somebody|something|sb|sth)\/[\w']+/gi, '$1')
  const toks = tokenize(src).map(t => t.norm)
  const els: El[] = []
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i]
    const next = toks[i + 1]
    if ((t === 'one' || t === 'someone' || t === 'somebody' || t === 'sb') && next === "'s") { els.push({ kind: 'poss' }); i++; continue }
    if (['someone', 'somebody', 'something', 'somewhere', 'sb', 'sth', 'doing'].includes(t) && !(t === 'doing' && toks[i - 1] === 'nothing')) { els.push({ kind: 'any' }); continue }
    if (t === 'oneself') { els.push({ kind: 'refl' }); continue }
    // 「agree to do」「be keen to do something」の do は動詞のプレースホルダ
    if (t === 'do' && toks[i - 1] === 'to' && (next === undefined || ['someone', 'something', 'sb', 'sth'].includes(next))) { els.push({ kind: 'any' }); continue }
    els.push({ kind: 'lit', forms: wordForms(t) })
  }
  while (els.length && els[0].kind === 'any') els.shift()
  while (els.length && els[els.length - 1].kind === 'any') els.pop()
  return els
}

type Res = { cost: number; skips: number; first: number; last: number } | null
const MAX_LIT_GAP = 3  // 同じ塊の語と語の間に挟まってよい語数（have half a mind → 've got half a mind）
const MAX_SLOT = 6     // someone / something に入る語数
const SKIP_COST = 3.5  // 表現の語が例文に無い（the fat is in the fire → the fat will be in the fire）

export function findPhraseSpan(phrase: string, text: string): { start: number; end: number } | null {
  // 「-ish」のような接尾辞の見出しは、語の末尾（ten-ish の -ish）を探す
  const suffix = phrase.trim().match(/^-([a-z]+)$/i)
  if (suffix) {
    const m = new RegExp(`[A-Za-z0-9](-?${suffix[1]})\\b`, 'i').exec(text)
    return m ? { start: m.index + 1, end: m.index + m[0].length } : null
  }
  const els = phraseElements(phrase)
  const litCount = els.filter(e => e.kind === 'lit').length
  if (litCount === 0) return null
  // 語の抜けは表現の半分未満まで（1〜2 語の表現は抜けなし）
  const maxSkips = Math.floor((litCount - 1) / 2)
  const toks = tokenize(text)
  const memo = new Map<string, Res>()

  const better = (a: Res, b: Res): Res => (!a ? b : !b ? a : b.cost < a.cost ? b : a)
  // j0 番目のトークンを強調範囲に含めて、残り r とつなぐ
  const take = (r: Res, j0: number | null, extra: number, skip = 0): Res => {
    if (!r || r.skips + skip > maxSkips) return null
    return {
      cost: r.cost + extra,
      skips: r.skips + skip,
      first: j0 === null ? r.first : Math.min(j0, r.first),
      last: j0 === null ? r.last : Math.max(j0, r.last),
    }
  }

  const solve = (i: number, j: number, prevLit: boolean): Res => {
    if (i === els.length) return { cost: 0, skips: 0, first: Infinity, last: -1 }
    const key = `${i}:${j}:${prevLit ? 1 : 0}`
    const hit = memo.get(key)
    if (hit !== undefined) return hit
    const el = els[i]
    let best: Res = null
    if (el.kind === 'lit') {
      const maxGap = prevLit ? MAX_LIT_GAP : 0
      for (let k = 0; k <= maxGap && j + k < toks.length; k++) {
        if (el.forms.has(toks[j + k].norm)) best = better(best, take(solve(i + 1, j + k + 1, true), j + k, k))
      }
      best = better(best, take(solve(i + 1, j, prevLit), null, SKIP_COST, 1))
    } else if (el.kind === 'any') {
      for (let k = 0; k <= MAX_SLOT && j + k <= toks.length; k++) {
        best = better(best, take(solve(i + 1, j + k, false), null, k * 0.01))
      }
    } else if (el.kind === 'poss') {
      // have someone's number → 've got his number のように、直前の語との間に 1〜2 語入ることがある
      const maxGap = prevLit ? MAX_LIT_GAP : 0
      for (let g = 0; g <= maxGap; g++) {
        const jj = j + g
        if (jj < toks.length && POSS_WORDS.includes(toks[jj].norm)) best = better(best, take(solve(i + 1, jj + 1, false), jj, g))
        for (let k = 1; k <= 3 && jj + k < toks.length; k++) {
          if (toks[jj + k].norm === "'s") best = better(best, take(solve(i + 1, jj + k + 1, false), jj, g + k * 0.01))
        }
      }
      best = better(best, take(solve(i + 1, j, false), null, 2))
    } else {
      if (j < toks.length && REFL_WORDS.includes(toks[j].norm)) best = better(best, take(solve(i + 1, j + 1, false), j, 0))
      if (j < toks.length && OBJ_WORDS.includes(toks[j].norm)) best = better(best, take(solve(i + 1, j + 1, false), j, 0.5))
      best = better(best, take(solve(i + 1, j, false), null, 2))
    }
    memo.set(key, best)
    return best
  }

  let pick: Res = null
  for (let j = 0; j < toks.length; j++) {
    const r = solve(0, j, false)
    if (!r || r.last < r.first || r.first !== j) continue
    if (!pick || r.cost < pick.cost || (r.cost === pick.cost && r.last - r.first < pick.last - pick.first)) pick = r
  }
  if (!pick) return null
  const a = toks[pick.first]
  const b = toks[pick.last]
  return { start: a.nt?.start ?? a.start, end: b.nt?.end ?? b.end }
}

// findPhraseSpan の結果で例文を [前, 強調, 後] の 3 つに分ける。見つからなければ強調は空。
export function splitByPhrase(phrase: string, text: string): [string, string, string] {
  const span = findPhraseSpan(phrase, text)
  if (!span) return [text, '', '']
  return [text.slice(0, span.start), text.slice(span.start, span.end), text.slice(span.end)]
}
