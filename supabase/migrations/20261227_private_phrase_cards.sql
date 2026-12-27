-- 持ち主だけが見られる表現カード。My単語帳にだけ出す個人用の表現に使う。
-- skip_reason は入れたままにして、辞書・検索・サイトマップには出さない。
ALTER TABLE public.phrase_cards
  ADD COLUMN IF NOT EXISTS owner_user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS phrase_cards_owner_user_id_idx
  ON public.phrase_cards (owner_user_id) WHERE owner_user_id IS NOT NULL;
-- owner_user_id が空の表現はこれまでどおり誰でも読める
ALTER POLICY "phrase_cards_select_all" ON public.phrase_cards
  USING (owner_user_id IS NULL OR owner_user_id = (SELECT auth.uid()));
