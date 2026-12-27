/**
 * EnglishVariant.ts
 * 見出し語のスペル・発音をイギリス式 / アメリカ式のどちらで見せるか
 */
export type EnglishVariant = 'uk' | 'us'

export const ENGLISH_VARIANTS: readonly EnglishVariant[] = ['uk', 'us']
export const DEFAULT_ENGLISH_VARIANT: EnglishVariant = 'uk'
export const ENGLISH_VARIANT_STORAGE_KEY = 'englishVariant'

export function isEnglishVariant(value: unknown): value is EnglishVariant {
  return value === 'uk' || value === 'us'
}
