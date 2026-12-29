-- profiles.english_variant: 見出し語のスペル・発音をイギリス式 / アメリカ式のどちらで見せるか。
-- 'uk' / 'us' のみ許可。NULL = 未設定（client 側の既定は 'uk'）。
-- 未適用。本番に出すときに適用する（列が無い間は端末内の選択だけが効く）。
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS english_variant TEXT
  CHECK (english_variant IS NULL OR english_variant IN ('uk', 'us'));
