import wordImages from '@/data/wordImages.json'
import { phraseIllustrationSrcForWord } from '@/lib/phraseIllustration'

// 単語のイラスト（語源の本と同じ絵）。画像は Supabase Storage の公開バケット word-images に
// <単語>.webp (800×600) で置く。このリポジトリは公開なので、画像はここに入れない。
// 画像を足すときは scripts/build-word-images.py で作り直し、バケットへ上げてから wordImages.json を更新する。
const WITH_IMAGE = new Set<string>(wordImages)

export function wordIllustrationSrc(word: string): string | undefined {
  return WITH_IMAGE.has(word)
    ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/word-images/${encodeURIComponent(word)}.webp`
    : phraseIllustrationSrcForWord(word)
}
