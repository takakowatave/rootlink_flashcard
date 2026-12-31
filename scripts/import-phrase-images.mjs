// 表現イラストを public/phrase-images/<id の先頭8文字>.webp (600×600) に取り込み、app/data/phraseImages.json に足す。
// 使い方:
//   node scripts/import-phrase-images.mjs <phrase_card_id>=<画像のパス> ...
//   node scripts/import-phrase-images.mjs <index.tsv>   (phrase_card_id 列と file 列があるもの。file は tsv からの相対パス)
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

// phrase_cards に無い語は id の代わりに英小文字の名前 (revise など) を付ける。記事では image="revise" で使う。
const JSON_PATH = 'app/data/phraseImages.json'
const NAME_RE = /^[a-z][a-z0-9-]*$/
const UUID_RE = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/

const pairs = process.argv.slice(2).flatMap((arg) => {
  if (!arg.endsWith('.tsv')) {
    const at = arg.indexOf('=')
    return [[arg.slice(0, at), arg.slice(at + 1)]]
  }
  const [head, ...rows] = readFileSync(arg, 'utf8').trim().split(/\r?\n/).map((l) => l.split('\t'))
  const idCol = head.indexOf('phrase_card_id')
  const fileCol = head.indexOf('file')
  if (idCol < 0 || fileCol < 0) throw new Error(`${arg}: phrase_card_id 列と file 列が必要です`)
  return rows.map((r) => [r[idCol], path.join(path.dirname(arg), r[fileCol])])
})
if (pairs.length === 0) throw new Error('取り込む画像を指定してください')
for (const [id, file] of pairs) {
  if (!(UUID_RE.test(id) || NAME_RE.test(id)) || !existsSync(file)) throw new Error(`id か画像が正しくありません: ${id} ${file}`)
}

const images = JSON.parse(readFileSync(JSON_PATH, 'utf8'))
const own = new Set(images.own)
for (const [id, file] of pairs) {
  const isCard = UUID_RE.test(id)
  const name = isCard ? id.slice(0, 8) : id
  await sharp(file).resize(600, 600).flatten({ background: '#fff' }).webp({ quality: 78, effort: 6 }).toFile(`public/phrase-images/${name}.webp`)
  if (isCard) {
    own.add(name)
    delete images.reuse[name]
  }
}
writeFileSync(JSON_PATH, JSON.stringify({ own: [...own].sort(), reuse: images.reuse }) + '\n')
console.log(`${pairs.length} 枚を取り込みました（専用の絵は合計 ${own.size} 枚）`)
