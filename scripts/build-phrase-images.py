"""Cuppa English の表現イラストを、RootLink の画面用にそろえる。

使い方: python3 scripts/build-phrase-images.py <対応表 assign.tsv> <file 列の基準フォルダ>
対応表の列は phrase_card_id / phrase / file / kind。複数の表現が同じ絵を指すときは画像を1枚だけ置く。
出力: public/phrase-images/<名前>.webp と app/data/phraseImages.json。
名前とキーは phrase_cards.id の先頭8文字（読み込むデータを小さくするため。重なりがあれば止める）。
"""
import csv
import json
import os
import shutil
import sys

from PIL import Image

SIZE = 600
OUT = "public/phrase-images"


def main() -> None:
    table, base = sys.argv[1], sys.argv[2]
    with open(table, newline="") as f:
        rows = list(csv.DictReader(f, delimiter="\t"))
    keys = [row["phrase_card_id"][:8] for row in rows]
    if len(set(keys)) != len(keys):
        sys.exit("id の先頭8文字が重なっています")

    # 絵の名前は、その絵を専用に描いた表現 (own) の id にする
    names: dict[str, str] = {}
    for row in sorted(rows, key=lambda r: r["kind"] != "own"):
        names.setdefault(row["file"], row["phrase_card_id"][:8])

    shutil.rmtree(OUT, ignore_errors=True)
    os.makedirs(OUT)
    for file, name in names.items():
        im = Image.open(os.path.join(base, file)).convert("RGB")
        im.resize((SIZE, SIZE), Image.LANCZOS).save(os.path.join(OUT, f"{name}.webp"), quality=78, method=6)

    pairs = {key: names[row["file"]] for key, row in zip(keys, rows)}
    data = {
        "own": sorted(k for k, v in pairs.items() if k == v),
        "reuse": {k: v for k, v in sorted(pairs.items()) if k != v},
    }
    with open("app/data/phraseImages.json", "w") as f:
        json.dump(data, f, separators=(",", ":"))
        f.write("\n")
    print(len(pairs), "phrases,", len(names), "images")


if __name__ == "__main__":
    main()
