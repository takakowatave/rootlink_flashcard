-- 瞬間英作文の「覚えるべき表現」を保存するときに呼ぶ。
-- RootLink に表現カードが無い文でも、文に付いた意味・例文・解説から持ち主だけに見えるカードを作り、
-- 熟語と同じ saved_phrase_cards に保存できるようにする。呼べるのはそのデッキの持ち主だけ。
CREATE OR REPLACE FUNCTION public.ensure_speaking_phrase_card(p_key text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_row record;
  v_card record;
  v_phrase text;
  v_senses jsonb;
  v_ja_highlight text[];
  v_id uuid;
BEGIN
  IF v_uid IS NULL OR p_key !~ '^speaking:[0-9]{4}$' THEN RETURN NULL; END IF;

  SELECT w.id, w.meaning, w.speaking INTO v_row
  FROM public.deck_words w JOIN public.decks d ON d.id = w.deck_id
  WHERE w.word = p_key AND d.owner_user_id = v_uid AND w.speaking IS NOT NULL
  LIMIT 1 FOR UPDATE OF w;
  IF NOT FOUND THEN RETURN NULL; END IF;
  IF v_row.speaking->>'phrase_card_id' IS NOT NULL THEN RETURN (v_row.speaking->>'phrase_card_id')::uuid; END IF;

  -- phrase_cards.phrase には ... を入れられない。画面と同じ ~ にする
  v_phrase := btrim(regexp_replace(v_row.speaking->>'phrase', '\.{2,}|…', '~', 'g'));
  v_senses := jsonb_build_array(jsonb_build_object(
    'sense_id', gen_random_uuid(),
    'meaning_ja', v_row.meaning,
    'meaning_en', NULL,
    'explanation_ja', v_row.speaking->'note'->>'explanation',
    'explanation_en', NULL,
    'example_en', v_row.speaking->'note'->>'example_en',
    'example_ja', v_row.speaking->'note'->>'example_ja',
    'example_en_highlight', v_row.speaking->'note'->'example_en_highlight',
    'example_ja_highlight', v_row.speaking->'note'->'example_ja_highlight'
  ));

  -- 平らな列への写しは意味と例文だけなので、和訳の強調部分はここで入れる（クイズはこの列を読む）
  IF jsonb_typeof(v_row.speaking->'note'->'example_ja_highlight') = 'array' THEN
    v_ja_highlight := ARRAY(SELECT jsonb_array_elements_text(v_row.speaking->'note'->'example_ja_highlight'));
  END IF;

  SELECT id, owner_user_id, skip_reason INTO v_card FROM public.phrase_cards WHERE phrase = v_phrase FOR UPDATE;
  IF FOUND THEN
    IF v_card.owner_user_id IS NOT NULL AND v_card.owner_user_id <> v_uid THEN RETURN NULL; END IF;
    v_id := v_card.id;
    -- 辞書に載せないと判定済みで中身の無い行は、本人用のカードにする
    IF v_card.owner_user_id IS NULL AND v_card.skip_reason IS NOT NULL THEN
      UPDATE public.phrase_cards
      SET owner_user_id = v_uid, senses = v_senses, example_ja_highlight = v_ja_highlight
      WHERE id = v_id;
    END IF;
  ELSE
    INSERT INTO public.phrase_cards (phrase, type, senses, example_ja_highlight, source, skip_reason, gate_checked_at, owner_user_id)
    VALUES (v_phrase, CASE WHEN v_phrase ~ '\s' THEN NULL ELSE 'word' END, v_senses, v_ja_highlight, 'conversation',
            '本人用: My単語帳だけで使う', now(), v_uid)
    RETURNING id INTO v_id;
  END IF;

  UPDATE public.deck_words
  SET speaking = jsonb_set(speaking, '{phrase_card_id}', to_jsonb(v_id::text))
  WHERE id = v_row.id;
  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.ensure_speaking_phrase_card(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ensure_speaking_phrase_card(text) TO authenticated;
