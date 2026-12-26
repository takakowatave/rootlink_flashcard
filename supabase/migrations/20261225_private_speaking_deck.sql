-- 持ち主だけが見られるデッキと、瞬間英作文の文。
-- 文の中身は個人の会話から作ったものなので、このリポジトリには置かない。

ALTER TABLE public.decks
  ADD COLUMN IF NOT EXISTS owner_user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS decks_owner_user_id_idx ON public.decks (owner_user_id);

ALTER TABLE public.deck_words
  -- 瞬間英作文の行だけに入る。形は app/types/Speaking.ts
  ADD COLUMN IF NOT EXISTS speaking jsonb,
  -- 一度作った音声の URL。同じ文で TTS を二度呼ばないために残す
  ADD COLUMN IF NOT EXISTS audio_url text;

-- owner_user_id が空のデッキはこれまでどおり誰でも読める
ALTER POLICY "public read" ON public.decks
  USING (owner_user_id IS NULL OR owner_user_id = (SELECT auth.uid()));
-- decks の RLS が効くので、読めるデッキの単語だけが返る
ALTER POLICY "public read" ON public.deck_words
  USING (deck_id IN (SELECT id FROM public.decks));

CREATE POLICY "Owners can update words in their own deck"
  ON public.deck_words FOR UPDATE TO authenticated
  USING (deck_id IN (SELECT id FROM public.decks WHERE owner_user_id = (SELECT auth.uid())))
  WITH CHECK (deck_id IN (SELECT id FROM public.decks WHERE owner_user_id = (SELECT auth.uid())));
