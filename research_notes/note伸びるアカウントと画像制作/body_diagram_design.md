# note記事本文の図解画像（in-article 図解）設計ルール — スマホ可読・保存・読了率のための数値ルール

調査日: 2026-12-06。対象: note.com本文画像、X/Instagram図解投稿。現行ジェネレーター（1080×1350、types: bars / compare / grid / list / flow）への適用を前提に整理。
注意: この分野の「数値ルール」の多くは、SNS運用会社やブロガーの経験則（一次データなし）である。公式仕様や学術研究で裏付けられたものは「公式」「研究」と明記した。

---

## 1. 図解の種類と使い分け／保存・シェアされやすい型

### Takeaway
「保存されやすい」のは、有益なノウハウを1枚〜数枚に**まとめた**型（比較・チェックリスト・手順・ランキング）だという点で各ソースは一致している。ただし「どの図解の型が何%多く保存されるか」を型ごとに比べた定量データは見つからなかった。フォーマット単位では、Instagramのカルーセル（複数枚）が保存数・エンゲージメントで最上位というベンチマークがある。

### Cited Findings
- 図解の目的別分類: 要素の交差（マトリクス）、順序（フロー）、数値（グラフ）、集合の重なり（ベン図）、時間（タイムライン／ガント）など — [EdrawSoft](https://www.edrawsoft.com/jp/make-your-illustration-clearer.html)、[Miro](https://miro.com/ja/graphic-organizer/types/)
- 2軸で分類するときはマトリクス、組織はツリー、手順は業務フロー、改善はPDCAサイクル — [ITmedia ビジネスID](https://www.itmedia.co.jp/bizid/spv/0912/01/news039_2.html)
- 外資コンサル流では、図解資料は「基本6型＋応用6型＝12型」を覚えれば足りるとされる。型の名前は会員限定で確認できなかった — [外資就活ドットコム](https://gaishishukatsu.com/archives/143168)
- X図解では、物語的な説明は**Z型**（左上→右上→左下→右下）、リスト・まとめは**F型**、手順は**フローチャート**を使い分ける。構成はPREP法か「導入→問題→解決→まとめ」。1枚1メッセージで、結論は右下に置く — [yoshikazunomori.com](https://yoshikazunomori.com/blog/digitalmarketing/x-illustration/)
- 保存されやすい内容は「有益情報・特殊ノウハウ」「ビジュアルの美しさ」「発見・驚き・共感」。保存されにくい投稿は、単枚・ムード写真中心、最終スライドにCTAがない、テーマが混在している、というもの — [Smart Share Lab (ownly)](https://www.ownly.jp/sslab/instagram-increase-technique)
- 保存はいいねの3〜5倍の重みとする見方がある。ただしMetaの公式数値ではない — [Smart Share Lab (ownly)](https://www.ownly.jp/sslab/instagram-increase-technique)
- Socialinsiderのベンチマーク（2023年1月〜2024年9月）: カルーセルのエンゲージメント率が平均0.50%で最も高く、全フォロワー規模で保存数も最多 — [Socialinsider Instagram Benchmarks PDF](https://socialinsider.io/data-geeks/Instagram_Benchmarks.pdf)
- Bufferが5,200万件超の投稿を分析した結果、リーチあたりのエンゲージメント率はカルーセル6.90%、リール3.31%。一方、リーチ自体は5万フォロワー未満ではリールが上回る — [Buffer](https://buffer.com/resources/instagram-reach-engagement-analysis/)
- X図解は、複雑なノウハウ系ではテキスト単体の2〜3倍以上のリーチが期待できるとされる。1〜4枚に凝縮するので保存価値が上がる。ただし根拠は示されていない — [yoshikazunomori.com](https://yoshikazunomori.com/blog/digitalmarketing/x-illustration/)
- X図解の1投稿は最大4枚が前提（Xの画像上限）。制作代行の料金体系も4枚単位 — [ココナラ出品例](https://coconala.com/services/3074116)
- 図解総研の近藤哲朗氏の考え: 図解には「練度レベル」があり、長文に矢印を1本入れただけのものはレベル1。目的に合わせて複数のテンプレート（型）から選び、カスタマイズする。描く前に、何を図解するかを棚卸しする — [flier](https://www.flierinc.com/column/labosession017)

### Inferences
- 転職・年収・副業・AI活用ジャンルで現行typesを使い分ける目安:
  - **bars（ランキング／棒グラフ）**: 職種別年収、副業月収の分布、AIツールの利用率など「数値の大小」を見せるとき。
  - **compare（比較表／ビフォーアフター）**: 転職エージェントA vs B、正社員 vs フリーランス、AI導入前 vs 導入後。
  - **grid（2×2マトリクス／カード一覧）**: 「年収×やりがい」「難易度×収益性」の副業マップ、ツール一覧。
  - **list（チェックリスト／Q&A／ランキング文字版）**: 「転職前にやること7つ」「面接NG質問」。保存動機が最も強い「後で見返す」型。
  - **flow（ステップ／タイムライン）**: 転職活動の流れ、副業開始までの手順、AIワークフロー。
- 追加候補のtype:
  - **「数字訴求」（big number）**: 「年収+120万円」「作業時間1/10」など1つの数字を画面の30〜40%の高さで見せる。冒頭のフックや章頭に向く。
  - **ピラミッド／階層**: スキルの段階、年収帯。
  - **タイムライン**: キャリア年表。
  - ベン図は日本語のラベルが詰まりやすく、スマホでは読みにくいので優先度は低い（推論）。
- 「保存」の動機は「後で使う」なので、チェックリスト・手順・比較表といった実行に使える型が最優先。数字訴求は「シェア／スクロール停止」用と役割を分ける。

### Gaps
- 図解の型別（比較 vs リスト vs フロー等）の保存率・シェア率の定量比較は、日英どちらのソースでも見つからなかった。
- 図解総研の公式な型体系（型名一覧）と、外資就活の「12の型」の中身は確認できなかった（会員限定・講座内容）。
- noteの「スキ」と図解の型の相関データは見つからなかった。

---

## 2. アスペクト比・サイズ・枚数・配置（note本文 / X / Instagram）

### Takeaway
note本文画像の**PC表示幅は620px**（それより大きい画像は縮小表示）。アップロードは元の比率のまま行われ、スマホでは本文幅いっぱいに表示される。そのため1080×1350（4:5）の縦長はスマホで1画面の大半を占め、図解としては有効。一方、PCでは620×775pxの大きな縦長になる。X・Instagramでも4:5（1080×1350）が推奨されており、本文とSNSで同じ画像を流用できる。

### Cited Findings
- note記事内画像: 表示幅620px（必須のアップロードサイズではない）。元の比率を維持し、620pxを超える画像は縮小表示。作業用サンプルは1240×930（4:3）。容量上限20MB（記事内画像）。見出し画像は1280×670（約1.91:1）。対応形式はJPG/PNG/WebP — [YouMind note画像サイズまとめ](https://youmind.com/ja-JP/note/sizes)、公式ヘルプ: [note 登録画像の推奨サイズ一覧](https://www.help-note.com/hc/ja/articles/360000231642)
  - 容量上限は、公式ヘルプが各画像10MB、YouMindが記事内20MBと**食い違っている**。安全側の10MB以下に収めるのがよい。
- Instagramの縦長は1080×1350（4:5）。プロフィールグリッドでは3:4（1012×1350）にトリミングされるため、左右端の文字は切れやすい — [ココナラブログ](https://coconala.com/blogs/2027462/618754)、[Figma](https://www.figma.com/resource-library/instagram-photo-size/)
- X図解の推奨は縦長4:5（1080×1350）または3:4（960×1280）で、スマホ画面の約80%を占める。PCでのセーフゾーンは中央60〜70%、各辺10%の余白。4枚投稿なら1枚目を縦長、2〜4枚目を16:9（1200×675）。PNGで幅1200px以上、高画質アップロードをONにする — [yoshikazunomori.com](https://yoshikazunomori.com/blog/digitalmarketing/x-illustration/)
- 上位100ブログには「350語に1枚以上」の画像があった（Blog Pros調査、Buffer経由） — [HubSpot](https://blog.hubspot.com/marketing/images-in-blog-posts-tips)
- リード段落の横（直後）にインライン画像がある記事のほうが読まれやすい（Buffer） — [HubSpot](https://blog.hubspot.com/marketing/images-in-blog-posts-tips)
- 表示速度: 47%のユーザーが2秒以内の読み込みを期待している（Akamai 2009）。8秒かかる画像は閲覧時間の約1%しか得られないが、速く読み込まれると約20%（NN/g）。写真は100KB未満を推奨 — [HubSpot](https://blog.hubspot.com/marketing/images-in-blog-posts-tips)

### Inferences
- **スマホでの実寸（推論）**: 一般的なスマホのCSS幅は375〜430pxで、noteの本文左右に余白があるため、画像の表示幅はおおむね340〜400px。1080px幅の画像は**約0.32〜0.37倍**に縮小される。1350px高は約430〜500pxになり、画面高（約670〜930px）の5〜7割を占める。「1画面1図解」にちょうどよい大きさ。
- **PCでは** 620×775pxで表示され、縦に長く感じる。PCも重視する記事では、1080×1080（1:1）か1080×810（4:3）の横長を併用する選択肢がある。ただし、スマホの比率が高いnote読者には4:5のままでよい（推論。noteのデバイス比率の公式値は見つからなかった）。
- **枚数**: 「350語に1枚」を日本語に換算すると（1語≒2〜2.5字として）約700〜900字に1枚。3,000〜5,000字の記事なら**図解4〜6枚**、さらに見出し（H2）ごとに1枚が目安（推論）。
- **配置**: ①冒頭のリード直後に「全体像／結論」の図解を1枚（Bufferの知見に合致）、②各H2の冒頭に要点図解、③末尾にまとめチェックリスト（保存誘導）。
- **ファイル**: PNGの文字図解は数百KBになりやすい。100KBの目安は写真向けなので、図解はPNGのまま**500KB以下**、可能ならWebPや減色PNG（pngquant）にする（推論）。

### Gaps
- note公式の「スマホ表示時の本文画像幅」と、タップ拡大の挙動の公式記述は確認できなかった。
- note読者のスマホ比率（公式値）は見つからなかった。
- note上で「図解の枚数」と読了率・スキの相関を示したデータは見つからなかった。

---

## 3. タイポグラフィ: スマホ可読性の数値

### Takeaway
1080px幅の画像はスマホで約1/3に縮小されるため、Appleの最小11pt・既定17ptから逆算すると、**本文は最低36px、推奨40〜48px／見出し64〜80px／強調数字120px以上**になる。1行の字数は**15字以内**（X図解の経験則）、1枚の文字量は**130字前後まで**（Instagramでは文字投稿で約22字まで、カルーセルで120〜160字）。

### Cited Findings
- Apple HIG（iOS/iPadOS）のテキストサイズは**既定17pt・最小11pt**。細いウェイトのカスタムフォントは推奨より大きくする — [Apple Human Interface Guidelines – Typography](https://developer.apple.com/design/human-interface-guidelines/typography)
- X図解の経験則: 見出しは最小36pt以上（理想は画面上で親指大）、行間は約1.5倍、1行15字以内、タイトル15字以内、ポイント3つ×各20字以内、1枚130字以内、要素の周りに15〜20%の余白 — [yoshikazunomori.com](https://yoshikazunomori.com/blog/digitalmarketing/x-illustration/)
- SAKIYOMI（Instagram運用会社）のルール: 強調は最大3か所。強調文字は通常の1.5倍以上（ジャンプ率）。フォントは1種類（ゴシック）。文字だけの投稿は余白7:文字3で約22字まで。写真主体なら約15字（文字2割・余白8割）。表紙では主役を決める。要素の端は2〜3px単位でそろえる — [SAKIYOMI](https://sns-sakiyomi.com/blog/special-blog/contents7/)
- Instagram文字入れの経験則: 見出し約60px、本文36px以上（ストーリーズ1080×1920の場合）。行間は1.2〜1.6倍。1行9〜13字以内。カルーセル1枚120〜160字。フォントは2種類まで。端から10〜15%の余白 — 下記の検索結果群から（[omniweb](https://omniweb.jp/m117/)、[petelier-design](https://petelier-design.com/blog/2026/07/07/ig-stories/)、[ハウスケアラボ](https://lifestyle.assist-all.co.jp/instagram-font-tips-apps-editing-tricks/)）。個別ページの数値の出所は全文で確認していない。
- 研究（日本語電子テキスト・小林ら）: 1行5〜40字で比べると、読書速度は行長とともに上がり、**20字/行以上で頭打ち** — [CiNii: Relation between Reading Speed, Eye Movements, and Line Length in Japanese Electronic Text Reader](https://cir.nii.ac.jp/crid/1390846637104169856?lang=en)
- 研究（英語・小画面、Atilgan, Xiong & Legge, PNAS）: 最高読書速度の80%を保つには**最低13字/行**が必要 — [phys.org](https://phys.org/news/2020-11-character-line-digital-text-affect.amp)
- 研究（日本デザイン学会・スマホ記事長）: 100字の文章は400字超より疲労が少ないが、情報量は400字前後で頭打ちになる。簡潔に伝えるなら100字程度が適する — [J-STAGE JSSD](https://www.jstage.jst.go.jp/article/jssd/72/0/72_190/_article/-char/en)

### Inferences（1080×1350ジェネレーター用の推奨値）
| 要素 | 推奨px（1080幅） | スマホ実寸換算（×0.34） | 根拠 |
|---|---|---|---|
| 強調数字（数字訴求） | 140〜220px | 約48〜75pt | ジャンプ率で本文の3倍以上 |
| タイトル／見出し帯 | 64〜80px（太字） | 約22〜27pt | SAKIYOMIの1.5倍ルール |
| 本文・ラベル | **40〜48px（最低36px）** | 約13.6〜16pt（最低12pt） | Apple最小11pt＋細字補正 |
| 注釈・出典・アカウント名 | 24〜28px | 約8〜9.5pt | 補助情報のみ。重要情報に使わない |
- 行間: 1.4〜1.6（本文）、見出しは1.2〜1.3。
- 1行の字数: 本文44pxで内寸（左右余白各80px→920px）なら最大約20字。**目標は13〜15字以内**（研究の下限13字・経験則15字の間）。
- 1枚あたりの文字量: **最大130字（推奨60〜100字）**、要素は最大7個（list/barsは5〜7項目）、強調は最大3か所。
- フォント: Noto Sans JP / M PLUS系のゴシック1ファミリー。ウェイトはBold（見出し）／Medium（本文）。Light・Thinは使わない（Appleの細字注意）。
- 1080幅・本文36px未満は、PCの620px表示では約20px相当で読めても、**スマホでは12pt未満**になり読みにくい。PC基準で作った図解がスマホで潰れる典型的な原因（推論）。

### Gaps
- 「画像幅に対する最小フォント比率」を直接研究したものは見つからなかった。上の表はAppleの最小値と推定表示幅から逆算した推論値。
- 日本語スマホで1行字数の最適値を直接示した研究は確認できなかった。

---

## 4. 配色ルール

### Takeaway
**3色以内**、比率は**ベース70〜75%／メイン20〜25%／アクセント5%**が日本のSNS・資料デザインでの定番。もともとはインテリアの配色理論なので目安として扱う。色覚多様性への配慮として、**CUD推奨配色セットver.4**のHEXを使い、色だけでなく形・ラベル・太さでも区別する。

### Cited Findings
- Instagram図解: 色は3色以内。ベース75%・メイン20%・アクセント5%。白抜きや反転で少ない色数でも見栄えを保つ。競合と色がかぶるなら中間色で差別化 — [SAKIYOMI](https://sns-sakiyomi.com/blog/special-blog/contents7/)
- 70:25:5（ベース・メイン・アクセント）はインテリア由来の考え方で、役割が明確な場合に有効 — [東洋経済オンライン](https://toyokeizai.net/articles/-/952500)、[ライフハッカー](https://www.lifehacker.jp/article/111006coloring/)
- スライド: ベース＝背景、メイン＝文章や図表の基本色、アクセント＝強調。文字色と背景色はコントラストを最優先 — [DIME](https://dime.jp/genre/2076448/)
- 「3色ルールとCUD」をセットで扱う実践資料 — [Speaker Deck 実践プレゼンテーションデザイン](https://speakerdeck.com/dragon2/jissen-purezenteshon-dezain)
- X図解: 最大3色（背景1・文字1・アクセント1）。例は白背景・濃紺文字・オレンジ強調 — [yoshikazunomori.com](https://yoshikazunomori.com/blog/digitalmarketing/x-illustration/)
- CUD推奨配色セットver.4（画面用）HEX:
  - アクセント: 赤 #FF4B00 / 黄 #FFF100 / 緑 #03AF7A / 青 #005AFF / 空 #4DC4FF / ピンク #FF8082 / オレンジ #F6AA00 / 紫 #990099 / 茶 #804000
  - ベース: 明るいピンク #FFCABF / クリーム #FFFF80 / 明るい黄緑 #D8F255 / 明るい空 #BFE4FF / ベージュ #FFCA80 / 明るい緑 #77D9A8 / 明るい紫 #C9ACE6
  - 無彩色: #FFFFFF / #C8C8CB / #84919E / #000000
  - 出典: [mokztk gist（cudo.jp準拠）](https://gist.github.com/mokztk/2dae18e44d20e7bf5e96de7e3f19ff30)。原典はCUDO（カラーユニバーサルデザイン機構）。自治体ガイドでも参照されている: [静岡県](https://www.pref.shizuoka.jp/_res/projects/default_project/_page_/001/012/684/mudshishin.pdf)、[山梨県](https://www.pref.yamanashi.jp/documents/52487/yamanashicudg.pdf)
- CUDの原則: できるだけ多くの人が見分けやすい配色を選ぶ。色を見分けにくい人にも情報が伝わるようにする（色名・形・文字でも区別）。文字と背景には明暗差をつける — [鳥取県 CUD資料](https://www.pref.tottori.lg.jp/secure/954780/22_05.pdf)
- 全体でフォントと色を統一すると、まとまりとブランド認知につながる — [ココナラブログ](https://coconala.com/blogs/2027462/618754)

### Inferences（ジェネレーター用パレット例）
- **背景（70〜75%）**: #FFFFFF または #F7F8FA（ごく薄いグレー）。noteの本文背景は白なので、図解に**薄い色の背景＋細い枠**をつけると本文との境界がはっきりする（推論）。
- **メイン（20〜25%）**: 濃紺 #1F2A44 または CUD青 #005AFF（見出し帯・棒グラフ・本文色）。
- **アクセント（5%）**: CUDオレンジ #F6AA00 か CUD赤 #FF4B00。「自社推奨」「最大値」「結論」の1か所だけに使う。
- **比較（compare）**: 「赤 vs 緑」は避け、**青 #005AFF vs オレンジ #F6AA00**（CUDで識別しやすい組み合わせ）にする。さらに「○／×」アイコンや「Before/After」のラベルを併記する。
- **コントラスト**: 本文の文字と背景のコントラスト比は4.5:1以上を目安にする（WCAG AA。今回のソースでは数値の一次確認はしておらず、一般知識）。#FFF100（黄）は白背景の文字には使わない。
- **ブランド統一**: アカウントごとにメイン色を1色に固定し、全図解の見出し帯を同じ色にする。シリーズとして認識され、保存・回遊につながる（推論）。

### Gaps
- 70:25:5や3色ルールが保存率・読了率を上げることを示す実証データは見つからなかった（経験則）。
- WCAGのコントラスト比4.5:1は、日本の公的CUDガイドの検索結果では数値として確認できなかった。

---

## 5. レイアウトルール（グリッド・視線誘導・見出し帯・アイコン・出典・透かし）

### Takeaway
「1枚1メッセージ」「上部に結論の見出し帯」「Z型かF型の視線誘導」「端から8〜15%の余白」「強調3か所まで」「重要情報は中央60〜70%」が共通ルール。出典とアカウント名は下端の小さな帯にまとめる。

### Cited Findings
- 視線誘導: 説明・ストーリーはZ型、リスト・まとめはF型。1枚1メッセージ、結論は右下、グリッド線とアイコンを使う。要素の周囲に15〜20%の余白 — [yoshikazunomori.com](https://yoshikazunomori.com/blog/digitalmarketing/x-illustration/)
- 余白: 端から10〜15%（フィード）、ストーリーは天地左右8〜10%を安全域とする。理由はトリミングとUI被り — 検索結果群（[petelier-design](https://petelier-design.com/blog/2026/07/07/ig-stories/) ほか）
- プロフィールグリッドでは3:4にトリミングされるので、重要情報は中央に寄せる — [ココナラブログ](https://coconala.com/blogs/2027462/618754)
- 見出しや目次だけで内容が分かるようにする（流し読み前提）。強調箇所に点線やスラッシュを入れて視線を誘導する。要素の端をそろえる — [SAKIYOMI](https://sns-sakiyomi.com/blog/special-blog/contents7/)
- 視覚的な要素を加えたプレゼンは、聴き手の同意を得る効果が43%高かった（ミネソタ大＋3M、1986） — [HubSpot](https://blog.hubspot.com/marketing/images-in-blog-posts-tips)
- 情報源の信頼性を判断するとき、ユーザーが最も重視するのは全体のビジュアルデザイン（Stanford Persuasive Technology Lab） — [HubSpot](https://blog.hubspot.com/marketing/images-in-blog-posts-tips)

### Inferences（1080×1350の具体グリッド案）
- **外側の余白**: 左右80px（7.4%）、上下72px。重要要素は中央の920×1200px内に置く。
- **上部の見出し帯**: 高さ180〜220px（全体の約15%）。メイン色の塗りに白抜き文字64〜76px。「結論」を言い切る（例: 「年収を上げる転職は“30代前半”が最多」）。
- **本体**: 12カラムグリッド（カラム幅約62px＋ガター16px）。list/barsは5〜7行、行の高さ120〜150px。gridは2×2か2×3（1セル約440×400px）。flowは縦方向に3〜5ステップ（スマホの縦スクロールに合う。横フローは字が小さくなるので避ける）。
- **強調**: アクセント色は1枚で最大3か所。数字は本文の2〜3倍のサイズ＋太字。単位（万円・%）は数字の0.5倍にして、数字そのものを目立たせる。
- **下部フッター帯**: 高さ64〜80px。左に「出典: ◯◯（2025）」24〜26px（グレー #84919E）、右にアカウント名かロゴ24〜28px（不透明度60〜80%）。中央に大きく重ねる透かしは可読性を落とすので、**フッターに小さく固定**する（推論。保存・転載時の出所表示として機能する）。
- **アイコン**: 各項目の左に1個、大きさ56〜72px、単色（メイン色）の線アイコン。装飾目的だけのアイコンは置かない。

### Gaps
- Z型・F型の視線パターンは主に英語Webページの研究から来ている。日本語の縦長図解画像での視線計測データは見つからなかった。
- 透かし・ロゴの位置と保存率の関係を示すデータは見つからなかった。

---

## 6. 図解クリエイター・ツール

### Takeaway
制作フローの主流は「生成AI（ChatGPT/Gemini/Claude）で要点抽出→Canva等のテンプレートで成形」。2025〜2026年は、Nano Banana（Gemini画像生成）やNapkin AIなど、日本語対応の図解生成AIも使われている。HTML→PNGで自動生成する方式は、数値ルールを守らせやすく再現性が最も高い（推論）。

### Cited Findings
- X図解の制作フロー: ChatGPT/Geminiで「タイトル・3ポイント・アクション」を抽出 → Grokでレイアウト案 → Canva（テンプレート・カラーパレット）。フォントはNoto Sans。Nano Bananaで日本語の図解を生成（「X用の4:5サイズ」と指定）。ほかにAdobe Express、Piktochart、NotebookLM。AIで制作時間が1/10になると主張（根拠なし） — [yoshikazunomori.com](https://yoshikazunomori.com/blog/digitalmarketing/x-illustration/)
- 図解総研（近藤哲朗代表理事、『ビジネスモデル2.0図鑑』『会計の地図』の著者）: 図には練度があり、テンプレートを選んでカスタマイズする — [flier](https://www.flierinc.com/column/labosession017)
- ピクト図解（板橋悟）: 「ヒト・モノ・カネ」をアイコンで表し、2種類のコネクタと2種類のオプションでビジネスモデルを描く手法 — [ダイヤモンド社](https://www.diamond.co.jp/_itemcontents/0201_biz/01272-7.html)
- 早稲田大の井上達彦教授「9つのビジネスモデル図解」 — [東洋経済オンライン](https://toyokeizai.net/articles/-/898061)

### Inferences
- 現行のHTML→PNGジェネレーターは、上の数値ルール（最小フォントサイズ、1行の字数、項目数、色の比率）を**バリデーションとして組み込める**。この点がCanvaの手作業より有利。例: 本文が36px未満、1行が20字超、1枚が130字超、アクセント色の要素が4つ以上、のいずれかでエラーにする。
- Mermaidは手軽だが、フォントサイズと配色の制御が弱く、スマホ向けの縦長図解には向かない（推論）。

### Gaps
- ハヤカワ五味氏の図解ルール、図解総研の具体的な「型一覧」、主要なX図解アカウントが公開している運用データは確認できなかった。
- Napkin AIの日本語品質や仕様の一次情報は今回取得していない。

---

## 7. エビデンス: 画像・図解が読了率・滞在時間・スキに与える効果

### Takeaway
「画像入り記事は閲覧数が94%多い」「SNSエンゲージメントが2.3倍」など英語圏の数字はあるが、多くは2012〜2014年の二次引用で、**noteで図解が読了率やスキに与える効果を示す一次データは見つからなかった**。自アカウントでのA/Bテストが必要。

### Cited Findings
- 画像入り記事は、画像なしより総閲覧数が94%多い（Jeff Bullas 2012） — [HubSpot](https://blog.hubspot.com/marketing/images-in-blog-posts-tips)
- 画像入り記事は、SNSでのエンゲージメントが2.3倍（BuzzSumo） — [Orbit Media](https://www.orbitmedia.com/blog/blog-image-best-practices/)
- インフォグラフィックを使うとWebトラフィックが平均12%増えるとの主張がある。出典の詳細は未確認 — 検索結果（[ontoplist](https://ontoplist.com/blog/visual-content-in-blogging)）
- NN/gの研究: 横の伝記テキストが316%多い面積を占めていても、人物写真のほうが10%長く見られた — [HubSpot（NN/g引用）](https://blog.hubspot.com/marketing/images-in-blog-posts-tips)
- 上位100ブログは350語に1枚以上の画像を使用 — [HubSpot（Blog Pros引用）](https://blog.hubspot.com/marketing/images-in-blog-posts-tips)
- スマホで読む文章は400字前後で情報量が頭打ちになり、長くなるほど疲労が増す（日本デザイン学会） — [J-STAGE](https://www.jstage.jst.go.jp/article/jssd/72/0/72_190/_article/-char/en)

### Inferences
- 上の日本デザイン学会の研究と合わせると、**400〜900字ごとに図解で「区切り」と「要約」を入れる**ことが、スマホでの疲労と離脱を減らすと考えられる（推論）。
- 検証方法: noteの記事分析（ビュー・スキ）で、同じテーマの「図解あり／なし」を比べる。ただしnoteのアナリティクスには読了率がないので、スキ率（スキ÷ビュー）と、X経由の保存・引用を代わりの指標にする（推論）。

### Gaps
- note上で画像・図解の有無と読了率・スキ率の関係を示したデータ（note公式・第三者とも）は見つからなかった。
- 英語圏の統計の多くは古く（2009〜2014年）、二次引用で、方法論の検証ができない。
