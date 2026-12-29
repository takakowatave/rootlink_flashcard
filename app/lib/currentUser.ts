import type { User } from '@supabase/supabase-js'
import { supabase } from './supabaseClient'

/**
 * 今ログインしているユーザーを、端末に保存されたセッションから返す。
 *
 * supabase.auth.getUser() は呼ぶたびに認証サーバーまで往復するので、画面の表示のたびに
 * 何回も呼ぶと、その分だけ待たされる。getSession() は期限が切れたときだけ通信する。
 * データを守っているのは DB 側の RLS なので、画面の出し分けや自分のデータの読み書きはこれで足りる。
 * メールアドレスの変更やゲストの登録など、最新のアカウント情報が要る所だけ getUser() を使う。
 */
export async function getCurrentUser(): Promise<User | null> {
  const { data: { session } } = await supabase.auth.getSession()
  return session?.user ?? null
}
