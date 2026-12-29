"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useProgressRouter } from "@/lib/navigationProgress";
import { supabase } from "@/lib/supabaseClient";
import { getActivityLog, calcStreak, recordActivity } from "@/lib/supabaseApi";
import { FaUserCircle } from "react-icons/fa";
import type { Profile } from "@/types/Profile";
import EditProfileModal from "@/components/EditProfileModal";
import Button from "@/components/Button";
import SearchBox from "@/components/SearchBox";
import { PHRASES_PUBLIC } from "@/lib/featureFlags";
import { guardQuery } from "@/lib/queryGuard";
import { PROFILE_CREATED_EVENT } from "@/components/AppShell";
import { resolveWord } from "@/lib/resolveClient";
import { emitQuotaExceeded } from "@/lib/quotaExceeded";
import { useDisplayLocale } from "@/lib/useDisplayLocale";
import { messages } from "@/lib/i18n/messages";

const Header = () => {
  const router = useProgressRouter();
  const pathname = usePathname();
  const locale = useDisplayLocale();
  const m = messages[locale].header;
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState(false);

  useEffect(() => {
    const match = pathname.match(/^\/word\/(.+)$/)
    setSearchValue(match ? decodeURIComponent(match[1]) : '')
  }, [pathname]);

  // 単語ページ上での検索は replace (履歴を積まない = 戻るで dashboard に戻れる)。
  // /word/[word] は ISR 化しているので、直前に /resolve で dictionary_cache に入れた
  // 新規語が 404 cache に化けないよう、遷移前にそのパスだけ明示的に revalidate する。
  const navigateAfterResolve = async (url: string) => {
    const word = url.match(/^\/word\/([^/?#]+)/)?.[1]
    if (word) {
      try {
        await fetch('/api/revalidate-word', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ word: decodeURIComponent(word).replace(/_/g, ' ') }),
        })
      } catch {
        // 失敗しても遷移自体は続行。古い HTML が最長 24h 残るだけで、
        // 続けて検索すれば次のナビで修復される。
      }
    }
    if (pathname.startsWith('/word/')) {
      router.replace(url);
    } else {
      router.push(url);
    }
  };

  const doSearch = async (rawQuery: string) => {
    if (isSearching) return;
    // システムガード: 空 / 長すぎ / 許可外文字 (記号・カナ・漢字・数字・全角) を弾く
    const guarded = guardQuery(rawQuery);
    if (!guarded.ok) {
      if (guarded.reason !== 'EMPTY') setSearchError(true);
      return;
    }
    const query = guarded.normalized;
    setIsSearching(true);
    setSearchError(false);
    try {
      const result = await resolveWord(query);
      if (result.status === 429 && (result.data as { reason?: string } | null)?.reason === 'QUOTA_EXCEEDED') {
        emitQuotaExceeded();
        return;
      }
      if (!result.ok) { setSearchError(true); return; }
      const r = result.data as { ok?: boolean; redirectTo?: string } | null;
      if (r?.ok === true && typeof r.redirectTo === 'string') {
        navigateAfterResolve(r.redirectTo);
        return;
      }
      const { data: phraseMatch } = PHRASES_PUBLIC
        ? await supabase
            .from('phrase_cards').select('id').ilike('phrase', query).not('meaning_ja', 'is', null).is('skip_reason', null).limit(1).maybeSingle()
        : { data: null };
      if (phraseMatch) {
        navigateAfterResolve(`/word/${query.replace(/\s+/g, '_')}`);
      } else {
        setSearchError(true);
      }
    } catch {
      setSearchError(true);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    doSearch(searchValue.trim());
  };

  useEffect(() => {
    const handler = (e: Event) => {
      const query = (e as CustomEvent<{ query: string }>).detail.query;
      setSearchValue(query);
      setTimeout(() => doSearch(query), 100);
    };
    window.addEventListener('tutorial-auto-search', handler);
    return () => window.removeEventListener('tutorial-auto-search', handler);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const loadStreak = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      await recordActivity(user.id)
      const dates = await getActivityLog(user.id)
      setCurrentStreak(calcStreak(dates));
    };
    const loadProfile = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setAuthed(!!user);
      setIsAnonymous(user?.is_anonymous === true);
      if (!user) { setProfile(null); return; }
      const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle<Profile>();
      if (data) setProfile(data);
    };
    loadProfile();
    loadStreak();

    const onVisible = () => { if (document.visibilityState === 'visible') loadStreak(); };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('streak-updated', loadStreak);
    window.addEventListener(PROFILE_CREATED_EVENT, loadProfile);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('streak-updated', loadStreak);
      window.removeEventListener(PROFILE_CREATED_EVENT, loadProfile);
    };
  }, [pathname]);

  return (
    <>
      <header className="sticky top-0 z-40 bg-white border-b border-line shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] pt-[env(safe-area-inset-top)]">
      <div className="h-14 flex items-center px-2 py-1 gap-2">
        <Link href="/" className="shrink-0">
          <img src="/logo.svg" alt="RootLink" className="h-[17px]" />
        </Link>

        {/* PC 検索: lg (1024px) 以上のみ。SP・iPad は Dashboard の右下 FAB
            (Dashboard.tsx) に集約して、ヘッダーには検索バーを置かない。 */}
        <div className="hidden lg:flex flex-1 items-center justify-center" data-tutorial="search">
          <SearchBox
            value={searchValue}
            onChange={v => { setSearchValue(v); setSearchError(false); }}
            onSubmit={handleSearch}
            isSearching={isSearching}
            searchError={searchError}
            wrapperClassName="w-full max-w-[400px]"
          />
        </div>

        <div className="ml-auto flex items-center gap-2 shrink-0">
          {authed === false && (
            <>
              <Link href="/signup"><Button variant="primary" size="sm">{m.signup}</Button></Link>
              <Link href="/login"><Button variant="secondary" size="sm">{m.login}</Button></Link>
            </>
          )}
          {authed === true && (
            <>
              {currentStreak > 0 && (
                <span className="flex items-center gap-0.5 text-sm font-bold text-quiz-review tabular-nums select-none">
                  🔥{currentStreak}
                </span>
              )}
              <button onClick={() => setIsModalOpen(true)}>
                {/* ゲスト (匿名ユーザー) は avatar_url があっても常にデフォルト人型アイコンを出す。
                    匿名ユーザー向けの Figma デザインに合わせる (登録前はアバターを設定させない)。 */}
                {!isAnonymous && profile?.avatar_url
                  ? <img src={profile.avatar_url} className="size-8 rounded-full object-cover" alt="avatar" />
                  : <FaUserCircle className="size-8 text-muted" />
                }
              </button>
            </>
          )}
        </div>
      </div>
      </header>

      <EditProfileModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        profile={profile}
        onUpdated={async () => {
          const { data: { user } } = await supabase.auth.getUser();
          if (!user) return;
          const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle<Profile>();
          if (data) setProfile(data);
        }}
      />
    </>
  );
};

export default Header;
