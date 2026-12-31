"""単語イラストの元絵 (正方形 PNG) を、単語ページ用の 800x600 WebP にそろえる。

使い方: python3 scripts/build-word-images.py <出力先> <元絵のフォルダ>...
同じ単語が複数のフォルダにあれば、先に書いたフォルダの絵を使う。root_ で始まる語根の絵は除く。
余白を落として 4:3 の真ん中に置くので、画面で絵の端が切れない。
画像は公開リポジトリに入れない。出力先はリポジトリの外にすること。
"""
import glob
import json
import os
import sys

from PIL import Image, ImageChops

W, H, PAD = 800, 600, 24

# 単語ページには本の例文が無いので、絵だけでは意味を取り違える単語は出さない。描き直したら外す
SKIP = {
    # 意味と逆の場面 (例文が否定文など)、表情が合わない
    "replicate", "sufficient", "sustain", "transmission",
    "discernible", "feasible", "legitimacy", "legitimate",
    # 単語ページのいちばん上の意味と、絵が描いている意味が違う
    "assimilate", "auspice", "avert", "conviction", "denomination", "elevation", "invalid", "possessed", "torture",
    # 絵の描き直し待ち、または別のものに見える
    "allude", "condescending", "dissension", "distend", "ignominious", "insolvent", "manipulate",
    # 絵だけでは意味が伝わらない
    "abduction", "compel", "concur", "confluence", "contravene", "conversely", "dictate", "engender",
    "expedient", "fluid", "impose", "inject", "malady", "malevolent", "pathological", "provision",
    "resurrection", "retribution",
    "abruptly", "connotation", "dissemble", "inherent", "inhibit", "levy", "manifest", "nominal", "notable",
    "ostensible", "persecution", "precedence", "pretence", "retain", "sanctity", "semblance", "static", "subversive",
    "viable",
}


def fit(path: str) -> Image.Image:
    im = Image.open(path).convert("RGB")
    white = Image.new("RGB", im.size, (255, 255, 255))
    mask = ImageChops.difference(im, white).convert("L").point(lambda v: 255 if v > 18 else 0)
    im = im.crop(mask.getbbox() or (0, 0) + im.size)
    scale = min((W - PAD * 2) / im.width, (H - PAD * 2) / im.height)
    im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
    # ほぼ白の地を白にそろえ、カードの白との境目が見えないようにする
    im = im.point(lambda v: 255 if v >= 250 else v)
    out = Image.new("RGB", (W, H), (255, 255, 255))
    out.paste(im, ((W - im.width) // 2, (H - im.height) // 2))
    return out


def main() -> None:
    dest, sources = sys.argv[1], sys.argv[2:]
    os.makedirs(dest, exist_ok=True)
    seen: dict[str, str] = {}
    for folder in sources:
        for path in sorted(glob.glob(os.path.join(folder, "*.png"))):
            word = os.path.basename(path)[:-4]
            if not word.startswith("root_") and word not in SKIP:
                seen.setdefault(word, path)
    for word, path in seen.items():
        fit(path).save(os.path.join(dest, f"{word}.webp"), quality=80, method=6)
    with open(os.path.join(dest, "wordImages.json"), "w") as f:
        json.dump(sorted(seen), f, indent=0)
        f.write("\n")
    print(len(seen), "words")


if __name__ == "__main__":
    main()
