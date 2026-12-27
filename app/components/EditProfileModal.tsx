"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { getUserPlan } from "@/lib/supabaseApi";
import { useAuthProvider } from "@/lib/useAuthProvider";
import { FaUserCircle } from "react-icons/fa";
import { BsPencil } from "react-icons/bs";
import { MdArrowBackIosNew } from "react-icons/md";
import ModalShell from "@/components/ModalShell";
import EditableField from "@/components/EditableField";
import SettingsSection from "@/components/SettingsSection";
import SettingsRow from "@/components/SettingsRow";
import EmailChangeModal from "@/components/EmailChangeModal";
import PasswordResetConfirmModal from "@/components/PasswordResetConfirmModal";
import DeleteAccountModal from "@/components/DeleteAccountModal";
import toast from "react-hot-toast";
import type { Profile } from "@/types/Profile";
import LanguageToggle from "@/components/LanguageToggle";
import VariantToggle from "@/components/VariantToggle";
import { useEnglishVariant } from "@/lib/EnglishVariantProvider";
import UpgradeModal from "@/components/UpgradeModal";
import NativePaywall from "@/components/NativePaywall";
import { getPlantImageSrc } from "@/lib/plantGrowth";
import { getActivityLog } from "@/lib/supabaseApi";
import { isNativePlatform } from "@/lib/isNativePlatform";
import { isNativeOrPreview } from "@/lib/isPreviewNative";
import { openNativeManageSubscriptions, signOutRevenueCat } from "@/lib/revenuecat";
import { decidePaywallVariant, type PaywallVariant } from "@/lib/paywall";
import type { DisplayLocale } from "@/types/DisplayLocale";
import { DISPLAY_LOCALE_STORAGE_KEY, DISPLAY_LOCALE_EVENT_NAME } from "@/types/DisplayLocale";
import { detectDisplayLocale } from "@/lib/displayLocale";
import Toggle from "@/components/Toggle";
import InfoBanner from "@/components/InfoBanner";
import Button from "@/components/Button";
import {
  canDeleteReminderSlot,
  clearReminders,
  DEFAULT_REMINDER_SETTINGS,
  ensureReminderPermission,
  loadReminderSettings,
  MAX_REMINDER_SLOTS,
  nextCustomSlotKey,
  nextCustomSlotTime,
  persistAndApplyReminders,
  type ReminderSettings,
  type ReminderSlotKey,
} from "@/lib/reminders";
import { MdAddCircle } from "react-icons/md";
import { HiOutlineTrash } from "react-icons/hi2";

// 'granted' | 'denied' | 'prompt' 等を返す。'prompt' 系は request で聞ける状態、
// 'denied' 以降は OS 設定でしか復帰しない。plugin が無い / エラー時は 'unknown'
// にしてセクション自体は現状維持（グレーアウトも InfoBanner も出さない）。
type NotifPermission = "granted" | "prompt" | "denied" | "unknown";

async function openNotificationSettings(): Promise<void> {
  try {
    const { NativeSettings, IOSSettings, AndroidSettings } = await import(
      "capacitor-native-settings"
    );
    await NativeSettings.open({
      optionIOS: IOSSettings.App,
      optionAndroid: AndroidSettings.AppNotification,
    });
  } catch {
    // plugin unavailable in web preview — silently skip
  }
}

function formatJPDate(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
}

// 「現在のプラン」の下に出す補足文言。
// - status=trialing → 「無料期間は○月○日まで」
// - status=active + will_renew=false → 「○月○日で終了します（自動更新なし）」
// - status=active + will_renew=true → 「次回更新日: ○月○日」
// - store が無い (テスター) や日付が取れないケースは何も出さない。
function buildPlanHelperText(params: {
  plan: "premium" | "free" | null;
  status: string | null;
  expiresAt: string | null;
  willRenew: boolean | null;
  store: "stripe" | "app_store" | "play_store" | null;
  locale: DisplayLocale;
}): string | null {
  const { plan, status, expiresAt, willRenew, store, locale } = params;
  if (plan !== "premium") return null;
  if (store === null) return null;
  const date = formatJPDate(expiresAt);
  if (!date) return null;
  if (status === "trialing") {
    return locale === 'en' ? `Free trial ends ${date}` : `無料期間は ${date} まで`;
  }
  if (status === "active" && willRenew === false) {
    return locale === 'en' ? `Ends ${date} (auto-renewal off)` : `${date}で終了します（自動更新なし）`;
  }
  if (status === "active") {
    return locale === 'en' ? `Next renewal: ${date}` : `次回更新日: ${date}`;
  }
  return null;
}

async function checkNotificationPermission(): Promise<NotifPermission> {
  try {
    const mod = await import("@capacitor/local-notifications");
    const state = (await mod.LocalNotifications.checkPermissions()).display;
    if (state === "granted") return "granted";
    if (state === "denied") return "denied";
    // prompt / prompt-with-rationale / undetermined 等はまとめて 'prompt'
    return "prompt";
  } catch {
    return "unknown";
  }
}

async function requestNotificationPermission(): Promise<NotifPermission> {
  try {
    const mod = await import("@capacitor/local-notifications");
    const state = (await mod.LocalNotifications.requestPermissions()).display;
    if (state === "granted") return "granted";
    if (state === "denied") return "denied";
    return "prompt";
  } catch {
    return "unknown";
  }
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  profile: Profile | null;
  onUpdated: () => void;
}

const AVATAR_ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const AVATAR_MAX_FILE_SIZE = 5 * 1024 * 1024;

export default function EditProfileModal({
  isOpen,
  onClose,
  profile,
  onUpdated,
}: Props) {
  const router = useRouter();
  const provider = useAuthProvider();
  const [plan, setPlan] = useState<"premium" | "free" | null>(null);
  // ゲスト (匿名ユーザー) のときは Figma のゲスト設定画面 (登録カード + 表示名 + Free プラン) に
  // 絞り、ログアウト・メール/パスワード・通知・退会・辞書表示言語は出さない。
  const [isAnonymous, setIsAnonymous] = useState(false);
  // ゲストでも Dashboard と同じ plantGrowth ロジックで実レベルの木アイコンを出す。
  const [plantSrc, setPlantSrc] = useState<string>("/plant/lv1.png");
  const [subscriptionStore, setSubscriptionStore] = useState<
    "stripe" | "app_store" | "play_store" | null
  >(null);
  const [subscriptionStatus, setSubscriptionStatus] = useState<string | null>(
    null,
  );
  const [subscriptionExpiresAt, setSubscriptionExpiresAt] = useState<
    string | null
  >(null);
  const [subscriptionWillRenew, setSubscriptionWillRenew] = useState<
    boolean | null
  >(null);
  const [isPortalLoading, setIsPortalLoading] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [paywallVariant, setPaywallVariant] = useState<Exclude<PaywallVariant, "none"> | null>(null);
  const [displayLocale, setDisplayLocale] = useState<DisplayLocale>("ja");
  const { variant, setVariant } = useEnglishVariant();
  const L = displayLocale === 'en'
    ? {
        settings: 'Settings',
        back: 'Back',
        profile: 'Profile',
        displayName: 'Display name',
        guest: 'Guest',
        enterName: 'Enter a display name',
        notSet: 'Not set',
        changeIcon: 'Change icon',
        account: 'Account',
        email: 'Email',
        googleManaged: 'Managed via Google account — cannot be changed here.',
        password: 'Password',
        settingsSection: 'Settings',
        currentPlan: 'Current plan',
        premium: 'Premium',
        tester: 'Tester',
        trialEnds: (d: string) => `Free trial ends ${d}`,
        nextRenewal: (d: string) => `Next renewal: ${d}`,
        dictLanguage: 'Dictionary display language',
        dictLanguageHelp: 'Switch between English-only and Japanese gloss modes.',
        englishVariant: 'Spelling and pronunciation',
        englishVariantHelp: 'Changes headword spelling, phonetic symbols and audio.',
        englishVariantLabels: { uk: 'British', us: 'American' },
        notifications: 'Notifications',
        notifOffTitle: 'Notifications are off',
        notifOffBody: 'Enable notifications in your device settings to receive reminders.',
        reminderToggle: 'Turn on reminder notifications',
        deleteSection: 'Delete account',
        deleteBtn: 'Delete account',
        deleteHelp: 'All learning data will be deleted. An active Premium plan will be cancelled automatically.',
        portalOpenFailed: 'Could not open the management screen',
        subscriptionNotFound: 'Subscription not found',
        errorOccurred: 'An error occurred',
        updateFailed: 'Failed to update',
        saved: 'Saved',
        unsupportedFormat: 'Only JPEG / PNG / WebP / GIF are supported',
        tooLarge: 'File size must be 5MB or less',
        iconUpdated: 'Avatar updated',
        uploadFailed: 'Upload failed',
        switchedLangJa: 'Switched to Japanese + English mode',
        switchedLangEn: 'Switched to English-only mode',
        emailChanged: 'Email address updated',
      }
    : {
        settings: '設定',
        back: '戻る',
        profile: 'プロフィール',
        displayName: '表示名',
        guest: 'ゲスト',
        enterName: '表示名を入力',
        notSet: '未設定',
        changeIcon: 'アイコン変更',
        account: 'アカウント',
        email: 'メールアドレス',
        googleManaged: 'Googleアカウントで管理されているため変更できません。',
        password: 'パスワード',
        settingsSection: '設定',
        currentPlan: '現在のプラン',
        premium: 'Premium',
        tester: 'テスター',
        trialEnds: (d: string) => `無料期間は ${d} まで`,
        nextRenewal: (d: string) => `次回更新日: ${d}`,
        dictLanguage: '辞書の表示言語',
        dictLanguageHelp: '英英モードと和英モードの切り替えができます。',
        englishVariant: '英語のスペルと発音',
        englishVariantHelp: '見出しのスペル、発音記号、音声が変わります。',
        englishVariantLabels: { uk: 'イギリス', us: 'アメリカ' },
        notifications: '通知',
        notifOffTitle: '通知がオフになっています',
        notifOffBody: 'リマインダーを受け取るには、端末の設定で通知を許可してください。',
        reminderToggle: '通知リマインダーをオンにする',
        deleteSection: 'アカウント削除',
        deleteBtn: '退会する',
        deleteHelp: 'すべての学習データが削除されます。Premium加入中の場合は自動的に解約されます。',
        portalOpenFailed: '管理画面を開けませんでした',
        subscriptionNotFound: 'サブスクリプション情報が見つかりません',
        errorOccurred: 'エラーが発生しました',
        updateFailed: '更新に失敗しました',
        saved: '保存しました',
        unsupportedFormat: '対応形式は JPEG / PNG / WebP / GIF のみです',
        tooLarge: 'ファイルサイズは 5MB 以下にしてください',
        iconUpdated: 'アイコンを更新しました',
        uploadFailed: 'アップロードに失敗しました',
        switchedLangJa: '和英モードに切り替えました',
        switchedLangEn: '英英モードに切り替えました',
        emailChanged: 'メールアドレスを変更しました',
      };
  const [email, setEmail] = useState<string>("");
  const [showEmailChange, setShowEmailChange] = useState(false);
  const [showPasswordReset, setShowPasswordReset] = useState(false);
  const [showDeleteAccount, setShowDeleteAccount] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [reminderSettings, setReminderSettings] = useState<ReminderSettings>(
    DEFAULT_REMINDER_SETTINGS,
  );
  const [notifPermission, setNotifPermission] = useState<NotifPermission>("unknown");

  const API_BASE =
    process.env.NEXT_PUBLIC_CLOUDRUN_API_URL ??
    "https://rootlink-server-v2-774622345521.asia-northeast1.run.app";

  const handleLogout = async () => {
    // 予約済みのローカル通知と保存済み設定は logout 時に必ず片付ける。
    // 別アカウントで再ログインしたときに前ユーザーの reminder が発火するのを防ぐ。
    await clearReminders();
    // RevenueCat の紐付けもリセット。別アカウントに前ユーザーの購入状態が
    // 引き継がれるのを防ぐ。
    await signOutRevenueCat();
    await supabase.auth.signOut();
    window.location.href = "/";
  };

  const handleManagePlan = async () => {
    setIsPortalLoading(true);
    try {
      if (subscriptionStore === "app_store" || subscriptionStore === "play_store") {
        const result = await openNativeManageSubscriptions();
        if (!result.ok) toast.error(L.portalOpenFailed);
        return;
      }
      // subscriptionStore === "stripe" (or フォールバックで null は表示ガードで来ない)
      // native は上の分岐で必ず openNativeManageSubscriptions に流すため、
      // ここで Stripe ポータル URL に window.location.href を代入する経路には
      // 到達しないはずだが、審査 NG の cloaking 事故 (呼び出し漏れ・future
      // refactor) を防ぐ最終防波堤として明示ガード。
      if (isNativePlatform()) return;
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const res = await fetch(`${API_BASE}/stripe/portal`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          origin: window.location.origin,
          locale: "ja",
        }),
      });
      const data = await res.json();
      if (data.ok && data.url) {
        window.location.href = data.url;
      } else {
        toast.error(L.subscriptionNotFound);
      }
    } catch {
      toast.error(L.errorOccurred);
    } finally {
      setIsPortalLoading(false);
    }
  };

  const handleUpgrade = async () => {
    // native と、Web プレビュー (?preview=native) は NativePaywall に流す。
    // 本番 Web では UpgradeModal (Stripe Checkout) を出す。
    if (isNativeOrPreview(isNativePlatform())) {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const variant = await decidePaywallVariant(user.id);
      if (variant !== "none") setPaywallVariant(variant);
      return;
    }
    setShowUpgradeModal(true);
  };

  const handleSaveDisplayName = async (draft: string) => {
    if (!profile) return;
    const { error } = await supabase
      .from("profiles")
      .update({ username: draft })
      .eq("id", profile.id);
    if (error) {
      throw new Error(L.updateFailed);
    }
    toast.success(L.saved);
    onUpdated();
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file || !profile) return;

    if (!AVATAR_ALLOWED_MIME_TYPES.includes(file.type)) {
      toast.error(L.unsupportedFormat);
      input.value = "";
      return;
    }
    if (file.size > AVATAR_MAX_FILE_SIZE) {
      toast.error(L.tooLarge);
      input.value = "";
      return;
    }

    setUploading(true);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
      const path = `${profile.id}/avatar-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("avatars")
        .upload(path, file, { upsert: true, contentType: file.type });
      if (upErr) throw upErr;
      const { data: urlData } = supabase.storage.from("avatars").getPublicUrl(path);
      const { error: updErr } = await supabase
        .from("profiles")
        .update({ avatar_url: urlData.publicUrl })
        .eq("id", profile.id);
      if (updErr) throw updErr;
      toast.success(L.iconUpdated);
      onUpdated();
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      if (/exceeded the maximum allowed size|payload too large/i.test(message)) {
        toast.error(L.tooLarge);
      } else if (/mime type|not allowed|invalid_mime_type/i.test(message)) {
        toast.error(L.unsupportedFormat);
      } else {
        toast.error(L.uploadFailed);
      }
    } finally {
      setUploading(false);
      input.value = "";
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    getUserPlan().then(setPlan);
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return;
      setIsAnonymous(user.is_anonymous === true);
      setEmail(user.email ?? "");
      // Dashboard の PlantStatus と同じ計算 (quizCount + loginDays × 3)
      // でゲストでも実レベルの木を出す。
      Promise.all([
        supabase
          .from("quiz_results")
          .select("word", { count: "exact", head: true })
          .eq("user_id", user.id),
        getActivityLog(user.id),
      ]).then(([quizRes, dates]) => {
        const quizCount = quizRes.count ?? 0;
        const loginDays = Array.isArray(dates) ? dates.length : 0;
        setPlantSrc(getPlantImageSrc(quizCount, loginDays));
      });
      supabase
        .from("subscriptions")
        .select("store, status, expires_at, will_renew")
        .eq("user_id", user.id)
        .maybeSingle()
        .then(({ data }) => {
          const store = data?.store;
          setSubscriptionStore(
            store === "stripe" || store === "app_store" || store === "play_store"
              ? store
              : null,
          );
          setSubscriptionStatus(
            typeof data?.status === "string" ? data.status : null,
          );
          setSubscriptionExpiresAt(
            typeof data?.expires_at === "string" ? data.expires_at : null,
          );
          setSubscriptionWillRenew(
            typeof data?.will_renew === "boolean" ? data.will_renew : null,
          );
        });
    });
    setDisplayLocale(detectDisplayLocale());
    // 実 native + Web プレビュー (?preview=native) の両方で通知セクションを
    // 出す。checkNotificationPermission は Capacitor が無い環境では 'unknown'
    // を返すので、Web でも表示に支障は無い。
    if (isNativeOrPreview(isNativePlatform())) {
      setReminderSettings(loadReminderSettings());
      checkNotificationPermission().then(setNotifPermission);
    }
  }, [isOpen]);

  // モーダル表示中にアプリが復帰したら permission を取り直す
  // （端末の設定でトグルを変えて戻ってきた等）
  useEffect(() => {
    if (!isOpen || !isNativeOrPreview(isNativePlatform())) return;
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        checkNotificationPermission().then(setNotifPermission);
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [isOpen]);

  const handleAllowNotifications = async () => {
    if (notifPermission === "denied") {
      // 拒否済みは request しても即 denied が返るので、端末の設定に飛ばす
      await openNotificationSettings();
      return;
    }
    const next = await requestNotificationPermission();
    setNotifPermission(next);
    if (next === "granted") {
      // 許可が取れたのでその場で予約を反映する
      await persistAndApplyReminders(reminderSettings);
    }
  };

  const updateReminderSettings = (patch: (prev: ReminderSettings) => ReminderSettings) => {
    setReminderSettings((prev) => {
      const next = patch(prev);
      // 保存＋通知の予約反映は非同期で走らせる。UI は即時反映で良い。
      void persistAndApplyReminders(next);
      return next;
    });
  };

  // OFF → ON への切替では未許可なら OS ダイアログを出し、拒否済みなら
  // 端末の通知設定を開く。denied のときはトグルを OFF に戻すだけで、
  // モーダル / エラー表示は出さない。ユーザーへの案内は section 冒頭の
  // InfoBanner (「通知がオフです」+「通知を許可する」) が担当する。
  const ensurePermissionForOn = async (): Promise<boolean> => {
    const res = await ensureReminderPermission();
    if (res.kind === "denied") {
      setNotifPermission("denied");
      return false;
    }
    if (res.kind === "granted") setNotifPermission("granted");
    return true;
  };

  // 「触れた＝許可を求める」で統一。ON 化・時刻変更のどの導線でも、未許可なら
  // OS ダイアログ or 設定画面を開く。checkPermissions() で granted なら
  // ensurePermissionForOn は副作用なしで即 true を返すので毎回呼んでよい。
  const handleMasterToggle = async (next: boolean) => {
    if (next) {
      const ok = await ensurePermissionForOn();
      if (!ok) return;
    }
    updateReminderSettings((prev) => ({ ...prev, masterEnabled: next }));
  };

  const handleSlotTimeChange = async (key: ReminderSlotKey, time: string) => {
    const current = reminderSettings.slots.find((s) => s.key === key);
    if (!current) return;
    const ok = await ensurePermissionForOn();
    if (!ok) return;
    updateReminderSettings((prev) => ({
      ...prev,
      slots: prev.slots.map((s) => (s.key === key ? { ...s, time, enabled: true } : s)),
    }));
  };

  const handleSlotToggle = async (key: ReminderSlotKey, enabled: boolean) => {
    if (enabled) {
      const ok = await ensurePermissionForOn();
      if (!ok) return;
    }
    updateReminderSettings((prev) => ({
      ...prev,
      slots: prev.slots.map((s) => (s.key === key ? { ...s, enabled } : s)),
    }));
  };

  const handleAddReminderSlot = () => {
    updateReminderSettings((prev) => {
      if (prev.slots.length >= MAX_REMINDER_SLOTS) return prev;
      return {
        ...prev,
        slots: [
          ...prev.slots,
          {
            key: nextCustomSlotKey(),
            label: "",
            time: nextCustomSlotTime(prev.slots),
            enabled: true,
          },
        ],
      };
    });
  };

  const handleDeleteReminderSlot = (key: ReminderSlotKey) => {
    updateReminderSettings((prev) => {
      const target = prev.slots.find((s) => s.key === key);
      if (!target || !canDeleteReminderSlot(target)) return prev;
      return { ...prev, slots: prev.slots.filter((s) => s.key !== key) };
    });
  };

  // profile 行が無い状態でモーダルが開いたら、その場で自己修復を試みる
  // AppShell のトリガーが効かなかった過去ユーザーの保険
  useEffect(() => {
    if (!isOpen || profile) return;
    let cancelled = false;
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || cancelled) return;
      const { data: existing } = await supabase
        .from("profiles")
        .select("id")
        .eq("id", user.id)
        .maybeSingle();
      if (existing || cancelled) {
        onUpdated();
        return;
      }
      const username =
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        user.email?.split("@")[0] ||
        "";
      const avatar_url =
        user.user_metadata?.avatar_url || user.user_metadata?.picture || null;
      const { error } = await supabase.from("profiles").insert({
        id: user.id,
        email: user.email,
        username,
        avatar_url,
      });
      if (!error && !cancelled) onUpdated();
    })();
    return () => {
      cancelled = true;
    };
  }, [isOpen, profile, onUpdated]);

  const handleLocaleChange = (locale: DisplayLocale) => {
    setDisplayLocale(locale);
    // 端末横断の最終保存先: profiles.display_locale。localStorage は後方互換の即時反映用キャッシュ。
    // CLAUDE.md の「localStorage を端末横断ストレージとして扱うのは禁止」ルールに合わせる。
    localStorage.setItem(DISPLAY_LOCALE_STORAGE_KEY, locale);
    window.dispatchEvent(new Event(DISPLAY_LOCALE_EVENT_NAME));
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        supabase.from("profiles").update({ display_locale: locale }).eq("id", data.user.id).then(() => {})
      }
    })
    toast.success(locale === "ja" ? L.switchedLangJa : L.switchedLangEn);
  };

  if (!isOpen) return null;

  return (
    <>
      <ModalShell
        open
        onClose={onClose}
        headerLeft={
          <>
            <button
              onClick={onClose}
              className="md:hidden p-2 rounded-full hover:bg-primary-subtle text-muted"
              aria-label={L.back}
            >
              <MdArrowBackIosNew className="size-6" />
            </button>
            <h2 className="hidden md:block text-base font-bold text-gray-950 pl-2">{L.settings}</h2>
          </>
        }
        headerRight={
          <button
            onClick={onClose}
            className="hidden md:block text-sm text-muted hover:text-primary-dark px-2"
          >
            閉じる
          </button>
        }
      >
        {/* pb-2: 外側 .fixed.inset-0 が safe-area-inset-bottom を padding として噛んでいる (globals.css) ため、
            さらに pb-8 を積むと iOS で余白が二重計算になる。中身側は最小限だけ。 */}
        <div className="px-5 md:px-6 pt-4 pb-2 flex flex-col gap-8">
            {isAnonymous ? (
              // ゲスト (匿名ユーザー) 向け: Figma `3136:400` 準拠。
              // 登録カード (アバター + 促し文 + "アカウント作成") を上部に出し、
              // アバター単独編集 UI・メール/パスワード・ログアウト・退会は出さない。
              <div className="flex flex-col gap-4 pt-2">
                <div className="bg-[#f8f9fa] rounded-[18px] px-3 py-4 flex flex-col items-center gap-4">
                  <div className="w-24 h-24 rounded-full bg-gray-200 flex items-center justify-center text-gray-400">
                    <FaUserCircle className="w-full h-full" />
                  </div>
                  <p className="text-base font-bold text-gray-950 text-center">
                    アカウントをつくるとマイページが使えます
                  </p>
                  <p className="text-xs text-gray-950 text-center leading-5">
                    学習データがバックアップされ、
                    <br />
                    ほかの端末やWebでも続きから学習できます。
                  </p>
                  <Button
                    variant="primary"
                    fullWidth
                    radius="lg"
                    className="h-[50px] text-sm font-medium"
                    onClick={() => {
                      // onClose() を先にすると設定モーダルが閉じて背後のダッシュボードが
                      // 一瞬見えてしまう。先に遷移を発火して、モーダルは遷移先がマウント
                      // した後にアンマウントされるタイミングに任せる。
                      router.push("/signup");
                    }}
                  >
                    アカウント作成
                  </Button>
                </div>

                {profile && (
                  <SettingsSection title={L.profile}>
                    <div className="flex items-center gap-3 py-3">
                      {/* Figma 3187:6410 の木レベル画像。plantGrowth.ts の
                          実スコア (quiz 回答数 + ログイン日数×3) で決定。 */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={plantSrc}
                        alt=""
                        className="size-[66px] shrink-0 object-contain"
                      />
                      <div className="flex-1 min-w-0">
                        <EditableField
                          label={L.displayName}
                          value={profile.username ?? ""}
                          placeholder={L.guest}
                          emptyLabel={L.guest}
                          onSave={handleSaveDisplayName}
                        />
                      </div>
                    </div>
                  </SettingsSection>
                )}
              </div>
            ) : (
              profile && (
                <>
                  {/* アバター */}
                  <div className="flex justify-center pt-2">
                    <div className="relative">
                      <div className="w-24 h-24 rounded-full bg-gray-300 overflow-hidden flex items-center justify-center">
                        {profile.avatar_url ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img src={profile.avatar_url} className="w-full h-full object-cover" alt="" />
                        ) : (
                          <FaUserCircle className="w-full h-full text-gray-400" />
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploading}
                        className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-white border border-line shadow-sm flex items-center justify-center text-gray-700 hover:bg-primary-subtle disabled:opacity-50"
                        aria-label={L.changeIcon}
                      >
                        <BsPencil size={14} />
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept={AVATAR_ALLOWED_MIME_TYPES.join(",")}
                        className="hidden"
                        onChange={handleAvatarUpload}
                      />
                    </div>
                  </div>

                  <SettingsSection title={L.profile}>
                    <EditableField
                      label={L.displayName}
                      value={profile.username ?? ""}
                      placeholder={L.enterName}
                      emptyLabel={L.notSet}
                      onSave={handleSaveDisplayName}
                    />
                  </SettingsSection>
                </>
              )
            )}

            {!isAnonymous && (
            <SettingsSection title={L.account}>
              <SettingsRow
                label={
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="whitespace-nowrap">{L.email}</span>
                    {provider === "google" && (
                      <span className="inline-flex items-center h-5 px-2 border border-primary text-primary text-[10px] font-bold rounded shrink-0 whitespace-nowrap">
                        Googleアカウント
                      </span>
                    )}
                  </span>
                }
                helperText={
                  provider === "google"
                    ? L.googleManaged
                    : undefined
                }
              >
                <p className="flex-1 text-base text-gray-900 truncate md:flex-none">{email || "—"}</p>
                {provider === "email" && email && (
                  <button
                    type="button"
                    onClick={() => setShowEmailChange(true)}
                    className="text-sm font-bold text-primary hover:underline whitespace-nowrap"
                  >
                    変更
                  </button>
                )}
              </SettingsRow>

              {provider === "email" && (
                <SettingsRow label={L.password}>
                  <p className="flex-1 text-base text-gray-900 tracking-widest md:flex-none">
                    ••••••••
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowPasswordReset(true)}
                    className="text-sm font-bold text-primary hover:underline whitespace-nowrap"
                  >
                    変更
                  </button>
                </SettingsRow>
              )}
            </SettingsSection>
            )}

            <SettingsSection title={L.settingsSection}>
              <SettingsRow
                label={L.currentPlan}
                helperText={buildPlanHelperText({
                  plan,
                  status: subscriptionStatus,
                  expiresAt: subscriptionExpiresAt,
                  willRenew: subscriptionWillRenew,
                  store: subscriptionStore,
                  locale: displayLocale,
                })}
              >
                {plan === "premium" ? (
                  <span className="inline-flex items-center h-6 px-2 border border-primary text-primary text-xs font-bold rounded">
                    {subscriptionStore !== null ? L.premium : L.tester}
                  </span>
                ) : (
                  <span className="text-sm text-gray-700">Free</span>
                )}
                {plan === "premium" && subscriptionStore !== null && (
                  <button
                    type="button"
                    onClick={handleManagePlan}
                    disabled={isPortalLoading}
                    className="text-sm font-bold text-primary hover:underline whitespace-nowrap disabled:opacity-50"
                  >
                    プランを管理
                  </button>
                )}
                {plan === "free" && (
                  <button
                    type="button"
                    onClick={handleUpgrade}
                    className="text-sm font-bold text-primary hover:underline whitespace-nowrap"
                  >
                    アップグレード
                  </button>
                )}
              </SettingsRow>

              {!isAnonymous && (
                <SettingsRow
                  label={L.dictLanguage}
                  helperText={L.dictLanguageHelp}
                >
                  <LanguageToggle value={displayLocale} onChange={handleLocaleChange} />
                </SettingsRow>
              )}

              <SettingsRow label={L.englishVariant} helperText={L.englishVariantHelp}>
                <VariantToggle
                  value={variant}
                  onChange={setVariant}
                  labels={L.englishVariantLabels}
                  ariaLabel={L.englishVariant}
                />
              </SettingsRow>
            </SettingsSection>

            {!isAnonymous && isNativeOrPreview(isNativePlatform()) && (
              <SettingsSection title={L.notifications}>
                {(notifPermission === "denied" || notifPermission === "prompt") && (
                  <div className="pt-4 pb-2 flex flex-col gap-3">
                    <InfoBanner
                      title={L.notifOffTitle}
                      body={L.notifOffBody}
                    />
                    <Button
                      variant="primary"
                      fullWidth
                      radius="full"
                      onClick={handleAllowNotifications}
                    >
                      通知を許可する
                    </Button>
                  </div>
                )}
                <SettingsRow label={L.reminderToggle}>
                  <Toggle
                    checked={reminderSettings.masterEnabled}
                    onChange={handleMasterToggle}
                    label={L.reminderToggle}
                  />
                </SettingsRow>
                {reminderSettings.slots.map((slot) => {
                  const disabled = !reminderSettings.masterEnabled;
                  const deletable = canDeleteReminderSlot(slot);
                  return (
                    <div
                      key={slot.key}
                      className="flex items-center justify-between py-4 border-b border-line last:border-b-0 gap-2"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <label
                          className={`inline-flex items-center rounded-md border border-slate-400 px-2.5 py-1 cursor-pointer ${
                            disabled ? "opacity-40 cursor-not-allowed" : ""
                          }`}
                        >
                          <input
                            type="time"
                            value={slot.time}
                            disabled={disabled}
                            onChange={(e) => handleSlotTimeChange(slot.key, e.target.value)}
                            // w-[58px] 固定だと Android 12h 表記 (「午前 07:00」) で
                            // 数字が切れるため、内容に合わせて広がるようにする。
                            className="bg-transparent text-[15px] font-medium text-gray-950 tabular-nums outline-none disabled:cursor-not-allowed"
                          />
                        </label>
                        {slot.label && (
                          <span
                            className={`text-base text-gray-950 truncate ${
                              disabled ? "opacity-40" : ""
                            }`}
                          >
                            {slot.label}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Toggle
                          checked={slot.enabled}
                          onChange={(next) => handleSlotToggle(slot.key, next)}
                          label={`${slot.label || slot.time} の通知`}
                          disabled={disabled}
                        />
                        {deletable && (
                          <button
                            type="button"
                            onClick={() => handleDeleteReminderSlot(slot.key)}
                            disabled={disabled}
                            className="p-1.5 text-gray-400 hover:text-red-500 transition-colors disabled:opacity-40 disabled:hover:text-gray-400"
                            aria-label={`${slot.label || slot.time} を削除`}
                          >
                            <HiOutlineTrash className="size-5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
                <div className="py-4">
                  <button
                    type="button"
                    onClick={handleAddReminderSlot}
                    disabled={
                      !reminderSettings.masterEnabled ||
                      reminderSettings.slots.length >= MAX_REMINDER_SLOTS
                    }
                    className="w-full h-10 flex items-center justify-center gap-1 border border-primary rounded-full text-sm font-medium text-primary disabled:border-slate-300 disabled:text-slate-300 disabled:cursor-not-allowed"
                  >
                    追加
                    <MdAddCircle className="size-6" />
                  </button>
                </div>
              </SettingsSection>
            )}

            {!isAnonymous && (
              <SettingsSection title={L.deleteSection}>
                <SettingsRow
                  label={L.deleteBtn}
                  helperText={L.deleteHelp}
                >
                  <button
                    type="button"
                    onClick={() => setShowDeleteAccount(true)}
                    className="text-sm font-bold text-red-600 hover:underline whitespace-nowrap"
                  >
                    退会手続きへ
                  </button>
                </SettingsRow>
              </SettingsSection>
            )}

            {/* ログアウト (ゲストは出さない) */}
            {!isAnonymous && (
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-8 h-11 rounded-full bg-gray-100 text-sm font-bold text-gray-700 hover:bg-primary-subtle"
                >
                  ログアウト
                </button>
              </div>
            )}
        </div>
      </ModalShell>

      <EmailChangeModal
        open={showEmailChange}
        onClose={() => setShowEmailChange(false)}
        currentEmail={email}
        onSent={(newEmail) => {
          setShowEmailChange(false);
          setEmail(newEmail);
          toast.success(L.emailChanged);
        }}
      />

      <PasswordResetConfirmModal
        open={showPasswordReset}
        onClose={() => setShowPasswordReset(false)}
        email={email}
        onSent={() => {
          setShowPasswordReset(false);
        }}
      />

      <DeleteAccountModal
        open={showDeleteAccount}
        onClose={() => setShowDeleteAccount(false)}
        hasActiveSubscription={subscriptionStore !== null && plan === "premium"}
        onDeleted={() => {
          setShowDeleteAccount(false);
          window.location.href = "/goodbye";
        }}
      />

      {showUpgradeModal && (
        <UpgradeModal onClose={() => setShowUpgradeModal(false)} reason="upgrade" />
      )}
      {paywallVariant && (
        <NativePaywall variant={paywallVariant} onClose={() => setPaywallVariant(null)} />
      )}
    </>
  );
}
