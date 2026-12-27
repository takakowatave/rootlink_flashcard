// アプリのストア URL。案内を出す場所が複数あるのでここに集約する。
// 空文字 = まだ公開していないアプリ。
export type AppKey = 'rootlink' | 'cuppa'
export type StoreKey = 'app_store' | 'google_play'

export const STORE_LINKS: Record<AppKey, Record<StoreKey, string>> = {
  rootlink: {
    // /jp/ を付けない: Apple 側でユーザーの国に応じて自動リダイレクトされるため、
    // 英語ユーザーにも US / UK / AU などのストアが開く。
    app_store: 'https://apps.apple.com/app/rootlink/id6809248684',
    google_play: 'https://play.google.com/store/apps/details?id=com.rootlink.app',
  },
  // ストア公開後に URL を入れると、イギリス英語の熟語ページの案内が Cuppa だけになる
  cuppa: {
    // iOS は 2026-12-27 公開。Android はクローズドテスト中なので空のまま
    app_store: 'https://apps.apple.com/app/id6840832952',
    google_play: '',
  },
}

export const CUPPA_RELEASED = Object.values(STORE_LINKS.cuppa).some(Boolean)
