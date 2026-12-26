import { supabase } from '@/lib/supabaseClient'
import { DISPLAY_LOCALE_EVENT_NAME, DISPLAY_LOCALE_STORAGE_KEY, type DisplayLocale } from '@/types/DisplayLocale'

export const LOCALE_COOKIE_NAME = 'rootlink_locale'

// 表示言語を決める共通ロジック。
// 1. URL の ?lang=  (呼び出し側で明示的に渡す場合はそれを優先)
// 2. ユーザーが明示的に選んだ値 (localStorage) があれば優先
// 3. なければブラウザ言語 → ja* → 'ja' / その他 → 'en'
// 4. SSR 時は 'ja'（主要ユーザーが日本語話者のため）
//
// 最終的には profiles.display_locale への移行予定。それまでは localStorage を
// 後方互換の読み取り元として扱う。
export function detectDisplayLocale(): DisplayLocale {
  if (typeof window === 'undefined') return 'ja'
  try {
    const url = new URL(window.location.href)
    const q = url.searchParams.get('lang')?.toLowerCase()
    if (q === 'ja' || q === 'en') return q
  } catch {}
  try {
    const saved = localStorage.getItem(DISPLAY_LOCALE_STORAGE_KEY) as DisplayLocale | null
    if (saved === 'ja' || saved === 'en') return saved
  } catch {}
  const lang = typeof navigator !== 'undefined' ? navigator.language.toLowerCase() : ''
  return lang.startsWith('ja') ? 'ja' : 'en'
}

// Cookie に locale を書いて、次回以降のリクエストがサーバー側で即 locale を
// 確定できるようにする。SSR の最初の HTML が正しい言語で返るのが目的。
// Cookie は 1 年。native (Capacitor WebView) でも `document.cookie` は動く
// (サイロは localStorage と同じく分かれるが、SSR locale は Web だけが見るので問題なし)。
export function writeLocaleCookie(locale: DisplayLocale) {
  if (typeof document === 'undefined') return
  try {
    const maxAge = 60 * 60 * 24 * 365
    document.cookie = `${LOCALE_COOKIE_NAME}=${locale}; path=/; max-age=${maxAge}; samesite=lax`
  } catch {}
}

// 熟語ページ用。解説が日本語でしか書かれていないので、ブラウザ言語では切り替えず日本語を基本にする。
// 英語になるのは ?lang=en か、ユーザーが設定で英語を選んだ (localStorage) ときだけ。
// ブラウザ言語で切り替えると、英語設定で描画する検索エンジンに日本語の解説が載らない (2026-12-16 決定)。
export function detectPhrasePageLocale(): DisplayLocale {
  if (typeof window === 'undefined') return 'ja'
  try {
    const q = new URL(window.location.href).searchParams.get('lang')?.toLowerCase()
    if (q === 'ja' || q === 'en') return q
  } catch {}
  try {
    const saved = localStorage.getItem(DISPLAY_LOCALE_STORAGE_KEY) as DisplayLocale | null
    if (saved === 'ja' || saved === 'en') return saved
  } catch {}
  return 'ja'
}

// ユーザーが切り替えボタンで言語を選んだときの共通処理。設定画面とフッターの両方がこれを呼ぶ。
// 端末横断の保存先は profiles.display_locale。localStorage は即時反映と未ログイン用のキャッシュ。
export async function saveDisplayLocale(locale: DisplayLocale): Promise<void> {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(DISPLAY_LOCALE_STORAGE_KEY, locale)
  } catch {}
  writeLocaleCookie(locale)
  // ?lang= が残っていると、再読み込みで選んだ言語より優先されてしまうので外す。
  try {
    const url = new URL(window.location.href)
    if (url.searchParams.has('lang')) {
      url.searchParams.delete('lang')
      window.history.replaceState(window.history.state, '', url.toString())
    }
  } catch {}
  window.dispatchEvent(new Event(DISPLAY_LOCALE_EVENT_NAME))
  const { data } = await supabase.auth.getUser()
  if (!data.user) return
  const { error } = await supabase.from('profiles').update({ display_locale: locale }).eq('id', data.user.id)
  if (error) console.error('display_locale の保存に失敗しました:', error)
}
