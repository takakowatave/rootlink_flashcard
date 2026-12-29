import { cache } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { supabase } from '@/lib/supabaseClient'
import { extractHeadings, type Post } from '@/lib/blog'
import BlogArticle from '@/components/blog/BlogArticle'
import BlogSidebar from '@/components/blog/BlogSidebar'
import { getHighlightTerms } from '@/lib/blogHighlights'
import {
  applyPublishedFilter,
  fetchAdjacentPosts,
  fetchPostEmbeds,
  fetchRelatedPosts,
  fetchTagCounts,
} from '@/lib/blogQueries'
import { blogIllustrationCoverSrc } from '@/lib/blogCover'
import { getAuthorByKey } from '@/lib/blogAuthor'

export const revalidate = 60
// 空の generateStaticParams を返すと「最初のアクセスで作り、以後は使い回す」動作になる。
// これが無いと revalidate を書いてあっても開くたびに作り直しになる。
export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  return []
}

type Params = { params: { slug: string } }

// 未来日付 (予約投稿) は applyPublishedFilter で弾かれるので、直アクセス時も
// 一致行が返らず notFound() に落ちる。
const fetchPost = cache(async (slug: string): Promise<Post | null> => {
  const { data } = await applyPublishedFilter(
    supabase
      .from('posts')
      .select('id, title, slug, content, tags, published_at, created_at, hero_image_url, thumb_image_url, meta_description, author_key, cta_deck_slug')
  )
    .eq('slug', slug)
    .maybeSingle()
  return (data as Post | null) ?? null
})

function buildDescription(post: Post): string {
  const manual = post.meta_description?.trim()
  if (manual) return manual
  return post.content.replace(/[#>*`_\[\]()]/g, '').slice(0, 120)
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const post = await fetchPost(params.slug)
  if (!post) return { title: 'Not Found' }
  const description = buildDescription(post)
  // 手動画像がなければ自動生成のカバー画像を使う
  const images = [{ url: post.hero_image_url ?? `https://www.rootlink.app/blog/${post.slug}/cover.png`, width: 1200, height: 630 }]
  return {
    title: post.title,
    description,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: { title: post.title, description, type: 'article', images },
    // 手動画像がなくても opengraph-image.tsx が必ず生成されるので large 固定
    twitter: { card: 'summary_large_image', title: post.title, description, images },
  }
}

export default async function BlogPostPage({ params }: Params) {
  const post = await fetchPost(params.slug)
  if (!post) notFound()

  const headings = extractHeadings(post.content)
  const [{ phraseMap, wordCardMap }, { prev, next }, { related }, categories] = await Promise.all([
    fetchPostEmbeds(post.content),
    fetchAdjacentPosts(post.published_at!),
    fetchRelatedPosts(post),
    fetchTagCounts(),
  ])

  return (
    <div className="mx-auto flex max-w-[1024px] flex-col items-start gap-8 px-4 py-2 sm:py-8 lg:flex-row">
      <main className="w-full min-w-0 lg:max-w-[672px]">
        <nav className="my-2 text-base">
          <Link href="/blog" className="text-muted hover:text-primary-dark">
            ← Blog
          </Link>
        </nav>

        <BlogArticle
          post={post}
          displayDate={post.published_at!}
          headings={headings}
          phraseMap={phraseMap}
          wordCardMap={wordCardMap}
          author={getAuthorByKey(post.author_key)}
          ctaDeckSlug={post.cta_deck_slug}
          prev={prev}
          next={next}
          highlightTerms={getHighlightTerms(params.slug)}
          coverSrc={`/blog/${params.slug}/cover.png`}
          illustrationCoverSrc={blogIllustrationCoverSrc(params.slug)}
        />
      </main>

      <aside className="w-full lg:w-[280px] lg:shrink-0">
        <div className="lg:sticky lg:top-8">
          <BlogSidebar related={related} categories={categories} />
        </div>
      </aside>
    </div>
  )
}
