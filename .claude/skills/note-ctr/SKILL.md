---
name: note-ctr
description: nagi_career の note 記事のクリック率（ビュー）を上げる作業。タイトル候補の採点、見出し画像（サムネ）の作り直し、公開済み記事のタイトル・サムネ・タグの刷新、ビュー実績の分析をするときに使う。「クリック率」「サムネ」「タイトルを変えて」「刷新」「伸びてない記事」などで使う。
---
# note クリック率の改善

ルールの本体は `docs/note-posting-rules.md`（「タイトルの決め方」「見出し画像」「ハッシュタグ」「クリック率の改善サイクル」）。ここは道具の早見表。

| やること | コマンド |
|---|---|
| ビュー実績を取得・分析（`reports/クリック分析.md`、`data/note-stats/`） | `node src/fetch-stats.js` |
| タイトル候補を採点（候補は10本書く） | `node src/score-title.js "候補1" "候補2" …` |
| 見出し画像だけ作る（style: impact / light / split / numeral） | `node src/cover.js <article.json> <out.png>` |
| タグを上限の30個まで埋める | `node src/build-tags.js <article.json>` |
| 公開済み記事のタイトル・サムネ・タグを差し替える | `node src/refresh-article.js <noteKey> <refresh.json> [--dry]` |

refresh.json の形：
```json
{"title": "新タイトル", "series": "career-stories",
 "cover": {"style": "light", "main": "ボーナス後に\n辞める？残る？", "em": "辞める？", "sub": "2人に1人が動く冬の逆算手順", "tag": "冬の賞与を待つ会社員へ"},
 "hashtags": ["足したいタグ"]}
```

守ること
- タイトル・画像の数字は本文にある値だけ。本文にない体験・実績は書かない。煽り語（最強・必ず・絶対 など）は使わない。
- 刷新は必ず `--dry` で画像を Read で確認してから本実行する。
- 手動で書かれた記事（`latest.json` の `auto: false`）は、オーナーの指示がない限り刷新しない。同じ記事は21日あける。
- noteは表示回数を公開していないので、クリック率そのものは測れない。ビュー数・1日あたりビュー・スキ率で判断する。
- `config/` の認証ファイルはコミットしない。
