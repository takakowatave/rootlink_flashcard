// 記事の表現イラスト1〜3枚を白枠のチェキ風に並べ、ブログの表紙 (1200×630) を作る。
// 使い方: node scripts/generate-blog-covers.mjs <slug> <中央のphrase_card_id> [左のid] [右のid]
// 作ったら app/data/blogCovers.json に slug を足す。
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import sharp from 'sharp'

const { chromium } = createRequire(import.meta.url)('playwright')
const [slug, center, left, right] = process.argv.slice(2)
if (!slug || !center ) {
  console.error('usage: node scripts/generate-blog-covers.mjs <slug> <centerId> [leftId] [rightId]')
  process.exit(1)
}

const { reuse } = JSON.parse(await readFile('app/data/phraseImages.json', 'utf8'))
const card = async (id, css) => {
  const key = /^[0-9a-f]{8}-/.test(id) ? id.slice(0, 8) : id
  const b64 = (await readFile(`public/phrase-images/${reuse[key] ?? key}.webp`)).toString('base64')
  return `<div class="c" style="${css}"><img src="data:image/webp;base64,${b64}"></div>`
}
const cards = right
  ? [
      await card(left, 'width:360px;left:36px;top:112px;transform:rotate(-6deg)'),
      await card(right, 'width:360px;right:36px;top:112px;transform:rotate(6deg)'),
      await card(center, 'width:470px;left:349px;top:36px;transform:rotate(-1.5deg)'),
    ]
  : left
  ? [
      await card(left, 'width:430px;right:110px;top:62px;transform:rotate(5deg)'),
      await card(center, 'width:450px;left:110px;top:46px;transform:rotate(-3deg)'),
    ]
  : [await card(center, 'width:470px;left:349px;top:36px;transform:rotate(-1.5deg)')]
const html = `<style>
body{margin:0;width:1200px;height:630px;position:relative;overflow:hidden;background:#cfe0ee}
.c{position:absolute;background:#fff;padding:16px 16px 40px;box-shadow:0 14px 34px rgba(61,90,122,.28)}
.c img{display:block;width:100%}
</style>
${cards.join('')}`

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
await page.setContent(html, { waitUntil: 'load' })
const png = await page.screenshot()
await browser.close()
await sharp(png).webp({ quality: 82 }).toFile(`public/blog-covers/${slug}.webp`)
