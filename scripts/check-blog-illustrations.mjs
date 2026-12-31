// ブログ記事の表紙と、各見出しに絵があるかを調べる。下書きも見られる。
// 使い方: node scripts/check-blog-illustrations.mjs <slug>
import { existsSync, readFileSync } from 'node:fs'

const slug = process.argv[2]
if (!slug) throw new Error('usage: node scripts/check-blog-illustrations.mjs <slug>')

const env = existsSync('.env.local')
  ? Object.fromEntries([...readFileSync('.env.local', 'utf8').matchAll(/^(\w+)=["']?(.*?)["']?$/gm)].map((m) => [m[1], m[2]]))
  : process.env
const url = env.NEXT_PUBLIC_SUPABASE_URL
const key = env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const get = async (query) => {
  const res = await fetch(`${url}/rest/v1/${query}`, { headers: { apikey: key } })
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`)
  return res.json()
}

const [post] = await get(`posts?select=content,published_at&slug=eq.${encodeURIComponent(slug)}&limit=1`)
if (!post) throw new Error(`記事がありません: ${slug}`)

const { own, reuse } = JSON.parse(readFileSync('app/data/phraseImages.json', 'utf8'))
const images = new Set([...own, ...Object.keys(reuse)])
const covers = new Set(JSON.parse(readFileSync('app/data/blogCovers.json', 'utf8')))
// 同じ表現の使い回し (app/lib/phraseIllustration.ts の SAME_PHRASE)
const same = new Map(
  [...readFileSync('app/lib/phraseIllustration.ts', 'utf8').matchAll(/'([0-9a-f]{8})': '([0-9a-f]{8})'/g)].map((m) => [m[1], m[2]])
)

console.log(`${slug}（${post.published_at ? `公開日時 ${post.published_at}` : '下書き'}）`)
console.log(`表紙: ${covers.has(slug) ? 'あり' : 'なし'}`)
for (const section of post.content.split(/\n(?=## )/)) {
  const heading = section.split('\n')[0]
  // 表現の見出しは「① 表現｜意味」の形
  if (!heading.startsWith('## ') || !/[｜|]/.test(heading)) continue
  const ids = [...section.matchAll(/<phrase-(?:card|illustration)\s+id=["']([^"']+)/g)].map((m) => m[1])
  const named = [...section.matchAll(/<phrase-illustration\s[^>]*image="([a-z0-9-]+)"/g)].some((m) => existsSync(`public/phrase-images/${m[1]}.webp`))
  const state = named || ids.some((id) => images.has(same.get(id.slice(0, 8)) ?? id.slice(0, 8))) ? '絵あり' : ids.length ? `絵なし ${ids.join(' ')}` : 'カードも絵もなし'
  console.log(`${heading.slice(3)}\t${state}`)
}
