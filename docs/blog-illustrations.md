# イギリス英語ブログの表紙と本文のイラスト

著者が `cuppa-english` の記事は、下書きも含めてすべて、表紙と本文をクレイ風の表現イラストで出す。絵がない表現は、描いてから公開する。

## 見え方

- 本文: 例文のすぐ下、カードの直前に白枠のチェキ風で1枚（`PhraseCheki`）
- 表紙: 1〜3枚のチェキを水色の背景に並べた 1200×630 の画像。記事の上と一覧のサムネに、写真より優先して出る

## 手順

1. 絵の有無を調べる
   ```bash
   node scripts/check-blog-illustrations.mjs <slug>
   ```
   `.env.local` に Supabase の URL と公開用キーが必要。`絵なし` と `カードも絵もなし` の見出しが対応の要るところ。
2. 絵を探す。同じ表現の絵だけを使い、合わない絵で代用しない。プロジェクトの共有フォルダ `/mnt/project-files/cuppa/` の中:
   - `illustration/conversation/assign.tsv`: 全表現の対応表（`phrase_card_id` 列と、`cuppa/` からの相対パスの file 列）。まずここを探す
   - `illustration/index.tsv`: アプリ用90枚。サイトに取り込み済み
   - `kindle/v3/illust/index.tsv`: Kindle本用38枚。`phrase_card_id` 列あり
   - `illustration/conversation/`: 会話表現用。表現と `phrase_card_id` の対応は `targets.tsv`、できた絵は `png/`
   - どこにもなければ、イラストを描くスレッドに表現と例文を渡して描いてもらう
3. サイトに取り込む
   ```bash
   node scripts/import-phrase-images.mjs <phrase_card_id>=<画像のパス> ...
   ```
   取り込んだ絵は、その表現のページ（`/word/...`）にも出る。
4. 本文に入れる
   - `<phrase-card id="..."></phrase-card>` がある表現は、取り込むだけで絵が出る
   - カードを置いていない表現は、例文のすぐ下に `<phrase-illustration id="phrase_card_id"></phrase-illustration>` と書く。絵だけが出る
   - 記事の見出しとカードの形が違うときは `phrase="..." meaning="..."` を id の後ろに足す
   - `phrase_cards` に無い語は、名前（`revise` など）で取り込み、`<phrase-illustration image="revise" phrase="revise" meaning="試験勉強する"></phrase-illustration>` と書く
   - 見出しの形だけが違う同じ表現（look after と look after someone など）は、`app/lib/phraseIllustration.ts` の `SAME_PHRASE` に足す
5. 表紙を作る。中央はタイトルの表現にする
   ```bash
   node scripts/generate-blog-covers.mjs <slug> <中央のid> [左のid] [右のid]
   ```
   作ったら `app/data/blogCovers.json` に slug を足す。
6. 手順1をもう一度実行し、`/blog/preview/<slug>` をスマホの幅で見る。絵が例文の場面と合っているかも確かめる。

絵の取り込みと表紙はコードなので、本番に出てから記事を公開する。記事の公開（`published_at`）は、下書きを見せて OK をもらってから。
