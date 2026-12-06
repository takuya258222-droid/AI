# note 見出し画像（ヘッダー/サムネ）デザイン調査 — 転職・キャリア・AI活用・副業・年収ジャンル向け

調査日: 2026-12-06
注意: note公式ヘルプ（help-note.com）はCloudflareのボット対策で本文を直接取得できなかった。公式ヘルプの内容は検索エンジンのスニペット経由と、二次記事の引用経由で確認している（一次本文は未読）。note APIによる人気記事の見出し画像の実物確認は権限上できなかった（Gapsを参照）。

---

## 1. 公式仕様：サイズ、トリミング、PC/スマホ、X(OGP)、セーフエリア

### Takeaway
**1280×670px（約1.91:1）で作るのが正解。** 高精細版は1920×1006px。比率が違う画像は、横長なら左右、縦長なら下側が切られる。X/FacebookのOGPも約1.91:1なので、1枚で全媒体をまかなえる。ただし「スマホの一覧やGoogle検索では正方形に近く切られる」という二次情報がある。そのため文字・顔・ロゴは**中央75%（左右約154〜160px、上下約80px内側）**に収め、最重要の語は**中央の正方形付近（約670×670）**に寄せるのが安全。

### Cited Findings
- 記事見出し画像の推奨サイズは1280×670px。推奨と異なる画像はトリミング表示され、容量上限は10MB。画像記事の1枚目もタイムラインでは1280×670の規格にトリミングされる（公式ヘルプ「登録画像の推奨サイズ一覧」、検索スニペット経由） — [note公式ヘルプ](https://www.help-note.com/hc/ja/articles/360000231642)
- 縦横比が合わない場合、横が長すぎれば両端、縦が長すぎれば下側が切れる（サムネ表示時に自動で1280×670へトリミング） — [note公式ヘルプ 見出し画像のポイント（スニペット）](https://www.help-note.com/hc/ja/articles/900000061623); [Canva note見出し画像解説](https://www.canva.com/ja_jp/learn/free-note_header-image/)
- クリエイターページやマガジンのヘッダーは、PCブラウザでは全体が表示されるが、スマホのブラウザやアプリでは中央部分が切り取られる（公式ヘルプ、スニペット経由） — [note公式ヘルプ](https://www.help-note.com/hc/ja/articles/360000231642)
- ヘッダー（クリエイターページ・マガジン）は1.91:1推奨で、高精細版は1920×1006px。表示されるのは中央の帯状エリアのみ — [YouMind noteサイズ](https://youmind.com/ja-JP/note/sizes); [ここみ note](https://note.com/fire_house_free/n/nf61acddd5e18)
- 対応形式はJPG・PNG・GIF。WebPとHEICは非対応。写真はJPG、文字入り画像はPNGが基本。上限10MB — [発信ラボ](https://hasshin-lab.comtri.jp/note-heading-image-size/)
- スマホの記事一覧とGoogle検索のサムネは約1:1の正方形に切り抜かれることがあり、左右が切れる。X/Facebookは約1.91:1で、上下がわずかに切れる — [発信ラボ](https://hasshin-lab.comtri.jp/note-heading-image-size/)（二次情報。公式では確認できていない）
- セーフエリアの目安：文字・顔・ロゴを中央75%に収める（上下左右から約12%内側）。本文では横約160px、縦約80px内側としている（編集部の目安） — [発信ラボ](https://hasshin-lab.comtri.jp/note-heading-image-size/)
- 表示環境によっては上下左右が数px削られるため、重要な要素は中央の安全エリアに置く。読者の8割以上がスマホで閲覧しているとされる — [堺あきら note](https://note.com/akira_sakai/n/n5dd518e5bed9)
- 見出し画像1枚が、記事上部・note内の記事一覧・クリエイターページ・SNSシェア・検索結果の5か所で使われる — [アメプレスラボ](https://amepress.client.jp/note-thumbnail-size.html)
- **2025年11月4日以降の仕様変更**：見出し画像が未設定の記事では、本文1枚目の画像または動画が自動でサムネになる。これはOGP（SNSシェア画像）には反映されず、自動サムネの編集やオフもできない。画像がない記事はnoteロゴになる。有料部分の画像は使われない。11/3以前の記事にも順次適用される — [note公式ヘルプ 自動サムネイル（スニペット）](https://www.help-note.com/hc/ja/articles/51597285945881); [過去記事への適用](https://www.help-note.com/hc/ja/articles/51989284013081)
- X の summary_large_image の推奨は1200×628px（約1.91:1）。許容範囲は2:1〜1:1で、範囲外は中央で切り取られる。テキスト・顔・ロゴは端から離す — [アドネス Xの画像サイズ](https://addness.co.jp/media/ximage-size/); [Figma](https://www.figma.com/ja-jp/resource-library/twitter-banner-size/)
- 情報の食い違い：koukoku.jpとCanvaのテンプレページは「1280×670＝16:9」と書いているが、1280×670は約1.91:1で、16:9（1280×720）ではない（表記の誤り） — [koukoku.jp](https://www.koukoku.jp/service/suketto/marketer/?p=24536)
- 「note公式がシェア時におすすめする比率は2:1」と補足する記事が検索スニペットにあったが、一次情報は確認できていない — 検索結果（[furi-ten](https://www.furi-ten.com/how-to-create-note-header-images/) / [Qiita](https://qiita.com/sunstripe2011/items/dbbb7cc6b9df102960dd) 付近、本文未確認）

### Inferences
- 生成器の基本キャンバスは**1280×670**。2xで出力するなら2560×1340、高精細なら1920×1006。いずれも1.91:1で、Xの1200×628に縮小しても切れはほぼ出ない。
- **3重のセーフエリア**で設計するのがよい。
  1. 全体の外周：上下左右から**約80px（縦）／約154px（横）**の余白。これで中央75%の領域になる。
  2. 主コピー（最重要の語）：**中央の正方形（x=305〜975、幅670）**に収める。正方形に切られても読める。
  3. 補助要素（ロゴ、シリーズ名、著者アイコン）は1の内側の四隅に置いてよい。ただし正方形クロップでは消える前提にする。
- 2025年11月以降は見出し画像未設定でも本文1枚目が使われる。ただしOGPには反映されないので、X拡散を狙うなら見出し画像の設定が必須。
- X側の仕様（訓練知識ベース、要確認）：2023年10月以降、Xのリンクカードはタイトル文字を表示せず、画像と左下のドメイン表記だけになった。このため、**画像内の文字がそのままタイトル代わりになる**。左下にドメイン表示が重なるので、左下隅には重要な文字を置かない。

### Gaps
- note公式ヘルプ本文は403のため未読。note内タイムライン／おすすめカード／検索一覧の実際のクロップ比率（スマホアプリの正方形化の有無）は、公式の一次情報を確認できなかった。
- 「シェア時は2:1推奨」という公式の記述が実在するかは未確認。

---

## 2. 人気記事の見出し画像のデザインパターン（文字量・フォント比率・太さ・縁取り・座布団・配色・人物・統一）

### Takeaway
ノウハウ系（転職・副業・AI活用など）は**文字入りが主流**。文字は**10〜15文字**に絞り、フォントは**Bold以上の太いゴシック**、**60〜80pt相当**。背景と文字の明暗差をはっきり付け、読みにくいときは**座布団（帯）や縁取り**を使う。色は**2〜3色**、フォントは**1〜2種**。文字位置と背景パターン（2〜3種）をシリーズで固定する。

### Cited Findings
- 文字数の目安は情報源で異なる。
  - 10文字以内 — [サムネAI](https://www.samune-ai.jp/blog/note-eyecatch-tsukurikata)
  - 10〜15文字 — [堺あきら note](https://note.com/akira_sakai/n/n5dd518e5bed9)
  - 15文字以内（10〜15文字に絞る） — [アメプレスラボ](https://amepress.client.jp/note-thumbnail-size.html)
  - キャッチ15〜20文字以内＋補足20文字以内 — 検索スニペット（[furi-ten](https://www.furi-ten.com/how-to-create-note-header-images/)ほか、本文未確認）
  - YouTubeサムネでは15〜20文字＋コントラスト比7:1以上＋人物の表情がCTR向上の要件とする記事あり — [stock-sun（スニペット）](https://stock-sun.com/column/thumbnail/)
- 1280×670のキャンバスで文字サイズ60〜80pt、Bold以上。細いフォントは縮小すると線が消えるため避け、太めのゴシックを基本にする — [発信ラボ](https://hasshin-lab.comtri.jp/note-heading-image-size/)
- 強調したい語だけ文字を大きくする（ジャンプ率）。ゴシック体（メイリオ、Noto Sansなど）が基本 — [堺あきら note](https://note.com/akira_sakai/n/n5dd518e5bed9)
- 「5選」「10分」「100%」など数字を入れると効果的 — [堺あきら note](https://note.com/akira_sakai/n/n5dd518e5bed9)
- 配色はメイン・サブ・アクセントの3色程度。背景と文字の明暗差をはっきりさせ、見づらい場合は帯状の図形（座布団）を文字の後ろに敷く — [堺あきら note](https://note.com/akira_sakai/n/n5dd518e5bed9)
- 明るい背景には濃い文字、暗い背景には明るい文字。半透明の帯を文字の下に敷く方法もある。企業ブランドならメインカラー1色・サブカラー1色・フォント1〜2種 — [発信ラボ](https://hasshin-lab.comtri.jp/note-heading-image-size/)
- 色は2〜3色（メイン・サブ・文字色）。フォントは1〜2種類まで。文字の位置は毎回そろえる（中央または左寄せ）。テンプレの背景パターンは2〜3種類で、半年に一度刷新 — [アメプレスラボ](https://amepress.client.jp/note-thumbnail-size.html)
- 視認性のルール：極太ゴシックを選び、背景と同化させないため二重の境界線（フチ取り）を入れ、必要なら座布団（帯）を使う — [stock-sun（スニペット）](https://stock-sun.com/column/youtube-thumbnail/)
- 背景と文字の色を重ねないようにし、シャドウや枠で視認性を上げる。ゴシック体のほうが画面で映える — [koukoku.jp](https://www.koukoku.jp/service/suketto/marketer/?p=24536)
- 写真の質が高く1枚で訴求できるなら文字なしでも効果はある。ただしノウハウ系の記事は短いテキストを入れたほうがクリック率が高い傾向がある（筆者の見解） — [堺あきら note](https://note.com/akira_sakai/n/n5dd518e5bed9)
- 本文の内容に合った画像を使うことを、note公式ヘルプが推奨している — [note公式ヘルプ タイトルと見出し画像のコツ（スニペット）](https://www.help-note.com/hc/ja/articles/360012426353)
- Canvaにはnote記事見出し画像のテンプレートが1,000件以上あり、キャリア・ビジネス系も多い（例：「ブラウン 黄色 モダン キャリア ビジネス note記事見出し」） — [Canva テンプレート](https://www.canva.com/ja_jp/note-article-headline-images/templates/)

### Inferences（HTML→PNG生成器用の推奨値。上記の情報源の数値から導いたもので、実測検証はしていない）
- **文字量**：主コピーは**8〜15文字を2行**（1行あたり最大8文字程度）。補助コピー（サブ）は**〜20文字を1行**。シリーズ名や著者名などのラベルは**〜10文字**。
- **フォントサイズ（1280幅基準）**：「60〜80pt」はCanva等のpt≒px換算で、主コピーは**80〜110px（画像幅の6〜9%）**を想定する。ただし正方形に切られても読めるよう、2行に収める（8文字×96px＝768pxなので、中央の670px正方形に収めるなら**約80px×8文字**）が一つの目安。強調語は主コピーの**1.3〜1.5倍**、補助コピーは主コピーの**0.4〜0.5倍（36〜44px）**。ラベルは**24〜30px**。
- **ウェイト**：Noto Sans JP 900（Black）または800。補助は700。
- **行間・字間**：見出しは line-height **1.15〜1.3**、letter-spacing **0〜0.02em**。太字の日本語は詰め気味にしたほうが塊として読める。
- **縁取り**：写真背景のときだけ文字に**白または黒のストローク（フォントサイズの6〜10%、2重なら外側にもう1層）**を付ける。単色背景ならストロークなしでよい。
- **座布団**：写真の上に文字を置く場合は、**不透明度80〜100%の帯**（例：#FFFFFF or #111111）。帯の内側余白は文字サイズの**0.3〜0.5倍**。
- **コントラスト**：WCAGの7:1以上を目標にする（YouTube系記事の「7:1以上」に合わせる）。
- **配色例（キャリア/年収系の信頼感＋強調）**：紺 #0B1F3A ×白 #FFFFFF ×アクセントの黄 #FFD400 またはオレンジ #FF7A00。**AI活用系**：濃紺/黒 #0F172A ×シアン #22D3EE ×白。**副業/年収系**：白 #FFFFFF ×黒文字 #111111 ×赤 #E60033 で数字を強調。いずれも3色以内に収める。これは筆者による推奨で、情報源の数値ではない。
- **数字の強調**：年収、%、日数などの数字は**色を変え、1.3〜1.5倍に拡大**する（例：「年収**+200万**」）。
- **シリーズ統一**：レイアウト（文字の位置）、ラベル帯、配色はシリーズで固定し、変えるのはコピーと背景バリエーション（2〜3種）だけにする。

### Gaps
- 転職・キャリア・AI活用ジャンルの人気note記事の見出し画像を、実物で集計できなかった（note検索APIへのアクセスが許可されず、画像を収集できなかった）。「文字入り」「写真のみ」「イラスト」の比率などの定量データはない。
- 縁取りの太さや座布団の不透明度を規定した一次情報はない。推奨値はInferencesに書いた筆者の推定である。

---

## 3. 見出し画像とCTR/スキのデータ（A/Bテスト）

### Takeaway
note公式によると、見出し画像の有無でPVとスキ数に**数十％の差**がつく。ただし、デザイン要素ごとのA/Bデータは日本語圏では見つからなかった。YouTubeの大規模分析（30万本超）では「顔あり/なしは全体ではほぼ同じ」で、**Financeでは顔ありが有利、Businessでは不利**、**複数の顔は単独の顔より良い**という結果だった。

### Cited Findings
- 見出し画像の有無で、ページビューやスキ数に数十パーセントの差がつく（note公式ヘルプ、スニペット経由） — [note公式ヘルプ 見出し画像のポイント](https://www.help-note.com/hc/ja/articles/900000061623)
- 「見出し画像がある記事は読まれやすい」という統計がある（note公式ヘルプ、自動サムネ説明内） — [note公式ヘルプ](https://www.help-note.com/hc/ja/articles/51597285945881)
- 1of10 Mediaによる2025年のバイラル動画30万本超（数万チャンネル）の分析：
  - 顔あり/なしの成績はほぼ同等。
  - 顔の効果は登録者数が一定以上のチャンネルでのみ、小さく現れる。
  - Financeは顔ありが好成績、Businessは顔ありが不振。
  - 複数の顔は単独の顔より好成績。
  - SEJ記事は2025年12月22日公開 — [Search Engine Journal](https://www.searchenginejournal.com/do-faces-help-youtube-thumbnails-heres-what-the-data-says/563944/)
- YouTube Studioのテスト機能はサムネを最大3案まで比較でき、勝敗はCTRではなく総再生時間で決まる。CTRが上がっても視聴時間が短くなるサムネは勝たない — [find-model insta-lab](https://find-model.jp/insta-lab/youtube-ab-test-strategy/); [Toptal](https://www.toptal.com/creator/post/youtube-thumbnail-ab-testing)
- 「人は画像情報をテキストの約60,000倍の速さで処理する」という記述は出典が示されていない（よく引用されるが根拠不明の数字） — [堺あきら note](https://note.com/akira_sakai/n/n5dd518e5bed9)

### Inferences
- 転職・年収は Finance/Business 寄りのジャンルで、顔の効果はジャンルによって逆に出る。そのため人物写真は必須とせず、**文字主体＋アイコン/イラスト**を基本にし、顔ありは自分でA/Bテストして判断するのが妥当。
- noteにはA/Bテスト機能がない。代替として、同系統の記事でテンプレA/Bを交互に使い、スキ率（スキ÷PV）をダッシュボードで比較する運用が考えられる。

### Gaps
- note記事を対象にした、見出し画像のデザイン（文字量・配色・顔）とCTRの関係を示す定量データは見つからなかった。
- 「数十パーセント」の具体的な数値と調査条件は、公式本文を読めず確認できなかった。

---

## 4. ツールとワークフロー（Canva/Figma/AI生成/note内蔵機能）と所要時間

### Takeaway
主流は **Canvaテンプレ（note編集画面から直接起動できる）** で、初回テンプレ作成に約30分、以降は**1枚約5分**。note公式は2023年11月16日に **Adobe Express（Firefly）連携の見出し画像生成**を開始した。フリー写真ならnote内の「みんなのフォトギャラリー」が手軽。

### Cited Findings
- note公式のCanva連携：「見出し画像を挿入」→「Canvaで画像を作る」の順で起動する — [堺あきら note](https://note.com/akira_sakai/n/n5dd518e5bed9); [Canva case study](https://www.canva.com/ja_jp/learn/case-studies-note/)
- noteとAdobeの連携で、Adobe Express（Firefly β）を使った見出し画像の生成機能を2023年11月16日に公開した。テキストから画像を生成でき、デスクトップ版で提供。FireflyはIPを侵害する生成をしない設計と説明されている — [Impress Watch](https://www.watch.impress.co.jp/docs/news/1547566.html); [Web担当者Forum](https://webtan.impress.co.jp/n/2023/08/30/45531)
- 初心者にはnote公式の「みんなのフォトギャラリー」を推奨。CanvaやAdobe Expressで1280×670を設定して作る — [koukoku.jp](https://www.koukoku.jp/service/suketto/marketer/?p=24536)
- 作業時間の目安（アメプレスラボ）
  - 日記：3分
  - 通常のノウハウ記事：10分
  - 力を入れた記事・有料記事：20〜30分
  - テンプレ初回作成：30分、以降は約5分 — [アメプレスラボ](https://amepress.client.jp/note-thumbnail-size.html)
- 作業時間の目安（サムネAI）：コツを知れば5分、テンプレ型AIサービスなら30秒、AI画像生成は1枚数分 — [サムネAI](https://www.samune-ai.jp/blog/note-eyecatch-tsukurikata)
- フリー素材サイト：Unsplash、Pexels、Pixabay、写真AC、イラストAC — [堺あきら note](https://note.com/akira_sakai/n/n5dd518e5bed9); [サムネAI](https://www.samune-ai.jp/blog/note-eyecatch-tsukurikata)
- 圧縮にはSquoosh。WebPとHEICはJPG/PNGに変換する — [発信ラボ](https://hasshin-lab.comtri.jp/note-heading-image-size/)

### Inferences
- 自動生成パイプラインで再現するなら、次の流れが考えられる。
  1. 記事タイトルから主コピー（8〜15字）と強調語（数字）を抽出する。
  2. ジャンル別テンプレ（配色、レイアウト固定）にHTMLで流し込む。
  3. 必要なら背景用のAIイラストやアイコンを生成する（文字はAIに描かせず、HTML側で描画する）。
  4. Playwright/Puppeteerで1280×670（deviceScaleFactor 2）のPNGを出力する。
  5. 正方形クロップのプレビューで主コピーが切れていないか自動チェックする。
- Canvaで「1枚5分」かかる工程は、テンプレ化したHTML→PNGで数秒にできる。

### Gaps
- Figma/Photoshopでの具体的なワークフローや、Midjourney/ChatGPT画像をnote見出しに使う定番手順を示した信頼できる記事は、今回は取得できなかった。
- Adobe Express連携が2026年現在も提供されているかは未確認（報道は2023年のもの）。

---

## 5. 日本語タイポグラフィ（フォント、行間・字間、改行、強調）

### Takeaway
**太いゴシック（Bold以上）を1〜2書体**にとどめ、強調は**サイズ差（ジャンプ率）と色変え**で付ける。フリーフォントは、Google Fonts配布の**Noto Sans JP（Black 900まで）やM PLUS 1**ならOFLで商用利用しやすい。

### Cited Findings
- ゴシック体（メイリオ、Noto Sans等）が基本。強調語だけサイズを上げてジャンプ率を付ける — [堺あきら note](https://note.com/akira_sakai/n/n5dd518e5bed9)
- 細いフォントは縮小時に線が消えるのでBold以上にする — [発信ラボ](https://hasshin-lab.comtri.jp/note-heading-image-size/)
- フォントは1〜2種類まで — [アメプレスラボ](https://amepress.client.jp/note-thumbnail-size.html)
- Google Fontsの大半はSIL OFLで、ロゴや印刷物を含めて商用利用可。ダウンロードサイトの「無料」は個人利用限定の場合があるので、元のライセンス文面を確認する — [Krea blog](https://www.krea.ai/blog/ja/where-to-find-free-fonts-and-font-types-explained-in-2026)
- 日本語フォントは字種が多く、収録範囲とウェイトの揃いが品質に直結する。見出し用と本文用で対にすると運用しやすい — [Krea blog](https://www.krea.ai/blog/ja/where-to-find-free-fonts-and-font-types-explained-in-2026)
- 配信者・YouTube向けの、商用可能でインパクトのある日本語フリーフォントのまとめ記事あり — [bloomeria](https://bloomeria.jp/blog/free-fonts-for-streaming); [Filmora](https://filmora.wondershare.jp/youtube-video-editing/impactful-font-for-youtube.html)

### Inferences（生成器の推奨。一般的なタイポグラフィの知見に基づく）
- 推奨フォント：**Noto Sans JP 900/800**（=源ノ角ゴシック Heavy相当、OFL）、**M PLUS 1p / M PLUS 1 の Black**、**Zen Kaku Gothic New Black**、ポップ寄りなら **M PLUS Rounded 1c ExtraBold**。いずれもGoogle Fontsで入手でき、OFL。
- 改行位置：意味の切れ目（文節）で改行し、助詞だけが行頭に来ないようにする。数字や単位（「年収600万」「3ヶ月」）は1行内で分割しない。HTMLでは `word-break: keep-all` と `<wbr>`、または手動の `<br>` で制御する。
- 行間 1.15〜1.3、字間 0〜0.02em（極太体は少し詰める）。和欧混在の数字は、欧文フォント（例：Inter Black / Montserrat Black）で1.1倍程度に大きくすると強調が効く。
- 強調方法の優先順位：①サイズ差（1.3〜1.5倍）②アクセント色 ③マーカー風の下線（文字高の30〜40%、半透明の黄色など）④座布団。全部を一度に使わない。

### Gaps
- 行間・字間の具体的な数値を示した日本語サムネ向けの一次情報は見つからなかった。Inferencesの値は推定である。

---

## 6. 著作権・規約（フリー素材、AI画像、人物写真）

### Takeaway
**「商用利用可・加工可」と明記された素材だけを使う。** ネットで検索した画像、他人のSNS画像、アニメのキャラクターは使わない。AI画像は文化庁「AIと著作権に関する考え方」（2024年3月）に従い、**既存作品との類似性と依拠性**がリスクになる（i2iは依拠が認められやすい）。商用利用の条件はツールの規約で確認する。

### Cited Findings
- 商用利用不可の素材を有料記事や収益化目的の記事に使うのは規約違反。検索で拾った他人の画像やアニメ・漫画のキャラクターは無断で使わない — [堺あきら note](https://note.com/akira_sakai/n/n5dd518e5bed9)
- Google画像検索や他者のSNS投稿からの無断使用はしない。フリー素材でも「商用利用可」「クレジット不要」など条件が異なり、フォントやイラスト素材のライセンスも確認が必要。Canvaのプレミアム素材には利用制限がある — [koukoku.jp](https://www.koukoku.jp/service/suketto/marketer/?p=24536)
- 文化審議会の小委員会が2024年3月15日に「AIと著作権に関する考え方について」を取りまとめた。法的拘束力はない — [文化庁資料](https://www.bunka.go.jp/seisaku/bunkashingikai/chosakuken/hoseido/r05_07/pdf/94021801_03.pdf)
- 学習段階（著作権法30条の4）と生成・利用段階は分けて考える — [PC Watch](https://pc.watch.impress.co.jp/docs/news/1506018.html)
- 既存作品との類似性と依拠性が認められると侵害になりうる。似ている生成物は許諾を得るか、大きく改変する — [NTTドコモビジネス](https://www.ntt.com/bizon/copyright_ai.html)
- 既存画像を入力するi2iでは依拠が肯定されやすい — [弁護士ドットコム](https://www.bengo4.com/c_23/n_16133/)
- 業務利用の候補としてAdobe Firefly、DALL·E 3（ChatGPT）、Imagen（Gemini）、Stable Diffusionがあり、商用可否や学習データの透明性が異なる — [お名前.com](https://www.onamae.com/business/article/278937/)
- FireflyはIPを侵害する生成を行わない設計（note×Adobeの発表） — [Impress Watch](https://www.watch.impress.co.jp/docs/news/1547566.html)

### Inferences
- 生成器では、**文字・図形・アイコン（OFLやMITのアイコン、例：Material Symbols / Lucide）だけで完結するテンプレ**を基本にすると、権利リスクが最小になる。
- AI画像を使う場合は背景・イラスト用途にとどめ、実在の人物、有名キャラクター、「〇〇風」の作家名プロンプトや、他人の画像を入力するi2iは避ける。
- 人物写真はストックフォト（商用可、モデルリリース済み）か本人の写真に限る。

### Gaps
- note利用規約そのものの画像関連条項は未取得。ChatGPT/Midjourneyの最新の商用利用規約の原文は確認していない。

---

## 付録：生成器用の推奨スペック案（上記の出典値と推論をまとめたもの）

| 項目 | 値 | 根拠 |
|---|---|---|
| キャンバス | 1280×670（出力は2x＝2560×1340、または1920×1006） | 公式推奨、1.91:1 |
| 外周の余白 | 横154〜160px / 縦80px（中央75%） | 発信ラボの目安 |
| 主コピーのゾーン | 中央の670×670の正方形内（x 305〜975） | スマホ一覧やGoogleの正方形クロップ対策（推論） |
| 左下隅 | 重要な文字を置かない | Xのドメイン表記が重なる（推論、要確認） |
| 主コピー | 8〜15字・2行・80〜110px・weight 900 | 10〜15字と60〜80ptの諸説から |
| 強調語/数字 | 主コピーの1.3〜1.5倍、アクセント色 | ジャンプ率（推論で数値化） |
| サブコピー | 〜20字・36〜44px・weight 700 | 補足20字以内（スニペット） |
| 色数 | 2〜3色、コントラスト7:1以上 | アメプレス・堺・stock-sun |
| フォント | 1〜2種（Noto Sans JP Black ほか） | アメプレス、OFL |
| 縁取り/座布団 | 写真背景のときのみ使う | stock-sun・堺 |
| シリーズ統一 | 文字位置・配色・ラベル固定、背景2〜3種 | アメプレス |
| 形式 | PNG（文字入り）、10MB以下、WebP不可 | 発信ラボ |
