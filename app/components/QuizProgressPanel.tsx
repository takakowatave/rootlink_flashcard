'use client'

import { useState, type ReactNode } from 'react'
import { HiChevronRight } from 'react-icons/hi'
import { MdClose } from 'react-icons/md'
import CardShell from '@/components/CardShell'
import ModalShell from '@/components/ModalShell'
import TriDonutChart from '@/components/TriDonutChart'
import QuizScopeSelector, { type QuizScope, type QuizScopeItem } from '@/components/QuizScopeSelector'
import QuizStatusHelp from '@/components/QuizStatusHelp'
import Button from '@/components/Button'
import { useDisplayLocale } from '@/lib/useDisplayLocale'
import { messages } from '@/lib/i18n/messages'

export type QuizDefaultMode = 'example' | 'word'

type Props = {
  header?: ReactNode
  mastered: number
  review: number
  hard: number
  unseen: number
  scopeItems?: QuizScopeItem[]
  selectedScope?: QuizScope
  onScopeChange?: (scope: QuizScope) => void
  buttonLabel: ReactNode
  buttonDisabled?: boolean
  onStart: () => void
  /**
   * 2 段 CTA の上段 (outline)。指定時は primary の上に積む。
   * デッキ画面の「全章を解く」で使う。SP fixed 帯 / md+ inline 帯 の両方に反映。
   */
  secondaryButtonLabel?: ReactNode
  secondaryButtonDisabled?: boolean
  onSecondaryStart?: () => void
  /** SP/native 用のコンパクト表示。donut を小さく、凡例を消し、余白を詰めて 1st view に収める */
  compact?: boolean
  /**
   * 設定 CardShell の直後 (画面下部の CTA spacer より前) に差し込む slot。
   * 章一覧などをここに置くと、CTA spacer との異常な空白を回避できる。
   */
  afterSettings?: ReactNode
  // 設定ブロック（任意）: 渡された時のみ表示。出題の出し方と見出し語の自動再生は、
  // 変更ハンドラが無ければ行ごと出さない（瞬間英作文には当てはまらないため）
  settings?: {
    defaultMode: QuizDefaultMode
    onDefaultModeChange?: (m: QuizDefaultMode) => void
    questionCount: number
    onQuestionCountChange: (n: number) => void
    questionCountMax: number
    questionCountMin?: number
    autoPlayAudio: boolean
    onAutoPlayAudioChange: (v: boolean) => void
    autoPlayHeadword: boolean
    onAutoPlayHeadwordChange?: (v: boolean) => void
  }
}

function ModeSegmented({
  value,
  onChange,
}: {
  value: QuizDefaultMode
  onChange: (m: QuizDefaultMode) => void
}) {
  const locale = useDisplayLocale()
  const q = messages[locale].quiz
  return (
    <div className="inline-flex border border-divider rounded-[4px] overflow-hidden">
      <button
        type="button"
        onClick={() => onChange('example')}
        className={`px-6 h-8 text-sm font-bold transition-colors ${
          value === 'example' ? 'bg-primary-light text-primary-hover' : 'bg-white text-dim'
        }`}
      >
        {q.defaultModeExample}
      </button>
      <button
        type="button"
        onClick={() => onChange('word')}
        className={`px-6 h-8 text-sm transition-colors ${
          value === 'word' ? 'bg-primary-light text-primary-hover font-bold' : 'bg-white text-dim font-normal'
        }`}
      >
        {q.defaultModeWord}
      </button>
    </div>
  )
}

function CountStepper({
  value,
  onChange,
  min,
  max,
}: {
  value: number
  onChange: (n: number) => void
  min: number
  max: number
}) {
  const locale = useDisplayLocale()
  const q = messages[locale].quiz
  const STEP = 5
  // 5 刻みに揃える。実質上限も STEP の倍数まで (max=36 なら実質 35)。
  // 既存の保存値が 5 の倍数で無くても (例: 36)、表示は 5 の倍数 (35) に正規化し、
  // ±STEP ボタン操作で保存値も 5 の倍数に収束する。
  const effMax = Math.max(min, Math.floor(max / STEP) * STEP)
  const display = Math.max(min, Math.min(effMax, Math.round(value / STEP) * STEP))
  return (
    <div className="inline-flex items-center gap-4">
      <button
        type="button"
        onClick={() => onChange(Math.max(min, display - STEP))}
        disabled={display <= min}
        aria-label={q.stepDecrease}
        className="size-8 rounded-full border border-line bg-white text-gray-700 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center text-lg leading-none hover:bg-primary-subtle transition-colors"
      >
        −
      </button>
      <span className="min-w-[2ch] text-center text-lg font-semibold text-gray-900 tabular-nums">{display}</span>
      <button
        type="button"
        onClick={() => onChange(Math.min(effMax, display + STEP))}
        disabled={display >= effMax}
        aria-label={q.stepIncrease}
        className="size-8 rounded-full border border-line bg-white text-gray-700 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center text-lg leading-none hover:bg-primary-subtle transition-colors"
      >
        +
      </button>
    </div>
  )
}

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-[31px] w-[51px] rounded-full transition-colors shrink-0 ${
        checked ? 'bg-primary' : 'bg-slate-300'
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 size-[27px] rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-[20px]' : 'translate-x-0'
        }`}
      />
    </button>
  )
}

function SettingRow({
  label,
  control,
}: {
  label: string
  control: ReactNode
}) {
  return (
    <div className="flex items-center justify-between gap-4 px-1 py-1">
      <span className="text-sm font-semibold text-gray-800">{label}</span>
      {control}
    </div>
  )
}

export default function QuizProgressPanel({
  header,
  mastered,
  review,
  hard,
  unseen,
  scopeItems,
  selectedScope,
  onScopeChange,
  buttonLabel,
  buttonDisabled,
  onStart,
  secondaryButtonLabel,
  secondaryButtonDisabled,
  onSecondaryStart,
  settings,
  compact = false,
  afterSettings,
}: Props) {
  const locale = useDisplayLocale()
  const q = messages[locale].quiz
  const c = messages[locale].common
  const hasSecondary = !!secondaryButtonLabel && !!onSecondaryStart
  const hasScope = scopeItems && selectedScope && onScopeChange
  const [settingsOpen, setSettingsOpen] = useState(false)

  return (
    <>
      <CardShell>
        {header && <div className="mb-2">{header}</div>}
        <div className={`flex justify-center ${compact ? 'py-1' : 'py-2'}`}>
          <TriDonutChart
            mastered={mastered}
            review={review}
            hard={hard}
            unseen={unseen}
            showLegend={!compact}
            size={compact ? 140 : 180}
          />
        </div>
        {hasScope && (
          <div className={compact ? 'mt-3' : 'mt-4'}>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold text-gray-400">{q.scopeHeader}</p>
              {/* compact 時 (native) は凡例が消えるので、? をここに出す */}
              {compact && <QuizStatusHelp />}
            </div>
            <QuizScopeSelector
              items={scopeItems!}
              selected={selectedScope!}
              onChange={onScopeChange!}
            />
          </div>
        )}
      </CardShell>

      {settings && (
        <>
          <CardShell>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="w-full flex items-center justify-between gap-4 px-1 py-1 text-left"
            >
              <span className="text-sm font-semibold text-gray-800">{q.settingsOpen}</span>
              <HiChevronRight className="size-5 text-muted shrink-0" />
            </button>
          </CardShell>

          <ModalShell
            open={settingsOpen}
            onClose={() => setSettingsOpen(false)}
            variant="halfsheet"
            headerLeft={
              <h2 className="text-base font-bold text-gray-950 pl-2">{q.settingsTitle}</h2>
            }
            headerRight={
              <button
                onClick={() => setSettingsOpen(false)}
                className="p-2 rounded-full hover:bg-primary-subtle text-muted"
                aria-label={c.close}
              >
                <MdClose className="size-6" />
              </button>
            }
          >
            <div className="py-2 lg:py-4">
              {settings.onDefaultModeChange && (
                <CardShell>
                  <SettingRow
                    label={q.defaultModeLabel}
                    control={
                      <ModeSegmented
                        value={settings.defaultMode}
                        onChange={settings.onDefaultModeChange}
                      />
                    }
                  />
                </CardShell>
              )}
              <CardShell>
                <SettingRow
                  label={q.questionCountLabel}
                  control={
                    <CountStepper
                      value={settings.questionCount}
                      onChange={settings.onQuestionCountChange}
                      min={settings.questionCountMin ?? 5}
                      max={settings.questionCountMax}
                    />
                  }
                />
              </CardShell>
              <CardShell>
                <SettingRow
                  label={q.autoPlayExampleLabel}
                  control={
                    <ToggleSwitch
                      checked={settings.autoPlayAudio}
                      onChange={settings.onAutoPlayAudioChange}
                      label={q.autoPlayExampleLabel}
                    />
                  }
                />
              </CardShell>
              {settings.onAutoPlayHeadwordChange && (
                <CardShell>
                  <SettingRow
                    label={q.autoPlayHeadwordLabel}
                    control={
                      <ToggleSwitch
                        checked={settings.autoPlayHeadword}
                        onChange={settings.onAutoPlayHeadwordChange}
                        label={q.autoPlayHeadwordLabel}
                      />
                    }
                  />
                </CardShell>
              )}
            </div>
          </ModalShell>
        </>
      )}

      {afterSettings}

      {/* SP/PC 共通で浮遊 CTA (フッター追従)。
          SP: secondary ありは縦積み、無しは primary 1本。帯の高さぶんの spacer を敷く。
          PC: secondary ありは横並び (左 secondary / 右 primary)。高さが低いので spacer は短め。 */}
      <div aria-hidden className={hasSecondary ? 'h-40 md:h-20' : 'h-24 md:h-20'} />

      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur border-t border-line px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:py-3">
        <div className={`mx-auto max-w-[600px] flex gap-2 ${hasSecondary ? 'flex-col md:flex-row' : 'flex-col'}`}>
          {hasSecondary && (
            <Button
              onClick={onSecondaryStart}
              disabled={secondaryButtonDisabled}
              variant="secondary"
              size="lg"
              fullWidth
              className="md:flex-1"
            >
              {secondaryButtonLabel}
            </Button>
          )}
          <Button
            onClick={onStart}
            disabled={buttonDisabled}
            variant="primary"
            size="lg"
            fullWidth
            className="md:flex-1"
          >
            {buttonLabel}
          </Button>
        </div>
      </div>
    </>
  )
}
