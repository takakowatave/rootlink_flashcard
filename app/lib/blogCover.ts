import blogCovers from '@/data/blogCovers.json'

// 記事の表現イラストを並べた表紙。public/blog-covers/<slug>.webp (1200×630)。
// scripts/generate-blog-covers.mjs で作る。ある記事では写真 (thumb_image_url) より優先する。
const WITH_COVER = new Set<string>(blogCovers)

export function blogIllustrationCoverSrc(slug: string): string | undefined {
  return WITH_COVER.has(slug) ? `/blog-covers/${slug}.webp` : undefined
}
