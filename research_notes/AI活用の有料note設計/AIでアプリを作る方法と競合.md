# AIでアプリを作る方法と競合（非エンジニア向け・確認日 2026-12-17）

凡例：「Cited Findings」は出典ページで確認した事実、「Inferences」は調査者の推論、「Gaps」は未確認事項。確認日はすべて 2026-12-17。料金・仕様は変動が速いので、執筆直前に公式ページで再確認すること。

## 1. Claude の Artifacts（アプリを作って公開・共有、AI機能つき、データ保存、無料プラン、閲覧側のアカウント）

### Takeaway
無料プランでも Artifacts でアプリ（小さな対話型ツール）は作れてリンク共有もできるが、「データを保存する」「外部アプリとつなぐ」は Pro 以上が必要。家計簿のように記録が残るアプリを Claude だけで完結させるには有料プランが前提になる。なお 2026-09-16 を境に「旧（レガシー）アーティファクト」と「新アーティファクト」で仕様が違い、古い解説記事（公開しないと保存できない／20MB上限）は旧仕様の説明である。

### Cited Findings
- Artifacts は Free / Pro / Max / Ultra / Team / Enterprise で利用可。プラン表では「チャット内のアーティファクト」「Docs・Slides・Design テンプレート」は Free 可、「Data テンプレート」「Sheets(beta)」「Whiteboards(beta)」「アプリ連携(Connect apps)」「データ保存(Store data)」は Free 不可で Pro 以上（Pro+ = Pro/Max/Ultra） — [What are artifacts (support.claude.com)](https://support.claude.com/en/articles/17153992-what-are-artifacts)
- チャットでアーティファクトを作成・編集するには設定の「Create and edit files」（旧称 Cloud code execution and file creation）をオンにする必要がある — [同上](https://support.claude.com/en/articles/17153992-what-are-artifacts)
- AI機能つきアプリ：アーティファクトから Claude を呼び出すアプリを作れる。「APIキー不要、作成者に費用はかからない」。利用量は使う人それぞれのプランの上限に計上される。利用者は自分の Claude アカウントでサインインする — [What are artifacts and how do I use them](https://support.claude.com/en/articles/9487310-what-are-artifacts-and-how-do-i-use-them)
- データ保存：Pro / Max / Ultra / Team / Enterprise、Web とデスクトップで利用可。「個人ストレージ（人ごとに別）」と「共有ストレージ（全員が同じデータを見る）」の2種。新アーティファクトの既定上限は 100MB かつ 25,000 ドキュメント（先に達した方）。ファイルアップロードは1ファイル20MB（SVGは2MB）、5,000ファイル、合計1GBまで — [同上](https://support.claude.com/en/articles/9487310-what-are-artifacts-and-how-do-i-use-them)
- 新アーティファクトは公開しなくてもデータ保存できる。レガシー（2026-09-16 より前にチャットで作成されたもの）は公開後のみ保存可・20MB・テキストのみで、公開を取り消すと保存データは完全に削除される。レガシーは動作・公開・共有は続けられるが新規作成はできない — [同上](https://support.claude.com/en/articles/17153992-what-are-artifacts)
- 共有（プラン別）：Free は「リンクを知っている全員」と共有可（docs・slides・sheets のみ、アカウント作成から30日以上が条件）。Pro/Max/Ultra はリンク共有＋メール招待(beta)。Team は組織内共有が基本で、外部共有がオンのときのみ「リンクを知っている全員」。Enterprise はさらにグループ共有 — [Publish and share artifacts](https://support.claude.com/en/articles/9547008-publish-and-share-artifacts)
- 閲覧側のアカウント：公開済みレガシーアーティファクトはアカウントなしで閲覧・利用でき、Claude を使う機能のときだけサインアップを求められる。リンク共有されたアーティファクトの多くはアカウントなしで開けるが、古い docs とすべての sheets はサインインが必要。Claude を使う部分は、サインインしていない人には動かない。保存データはサインインしていない人には見えず、組織外の人はサインイン後に読めるが変更できない — [同上](https://support.claude.com/en/articles/9547008-publish-and-share-artifacts)
- 注意書き：共有ストレージを使うアーティファクトは開いた全員に入力内容が見えるので、機微情報を入れる前にストレージ種別を確認すること — [同上](https://support.claude.com/en/articles/9547008-publish-and-share-artifacts)
- スマホ：iOS/Android でも作成・閲覧・編集可。共有設定の変更は Web かデスクトップ。Pro/Max/Ultra はホーム画面ウィジェット(beta)を追加でき、連携アプリの利用と入力の保存ができる — [What are artifacts and how do I use them](https://support.claude.com/en/articles/9487310-what-are-artifacts-and-how-do-i-use-them)
- （二次情報）2026-11-24 から、アーティファクトを Mac/Windows のアプリとしてインストールできる機能が始まり、通知・メニューバー・PC全体へのアクセスなどの許可を出せる、と note 記事が解説。対象は一部プランとデスクトップ版 — [スマートエイト note](https://note.com/smart_eight/n/n433734dee5a2)

### Inferences
- 「無料で作って見せる」まではできるが、「記録が残る家計簿」「みんなで使う備品台帳」は Pro（月約20ドル）が実質必須。noteでは「無料でできること／Proで初めてできること」を表で正直に分けると、競合の「無料で作れる」煽りとの差別化になる。
- AI機能つきアプリは使う側も Claude アカウントが必要で、利用量は使う側持ち。「社内に配れば全員無料で使える」とは書けない。
- 2026年9月以前の解説（note含む）は旧仕様のままのものが多いと考えられ、「最新仕様に合わせた手順」自体が価値になる。

### Gaps
- Free プランで「対話型ツール（HTMLアプリ）」のリンク共有ができるか。共有ページの記述は「Free は docs, slides, sheets のみ」だが、プラン表では Sheets は Pro 以上で、記述が一見食い違う。実機確認が必要（未確認）。
- 日本語版ヘルプ（support.claude.com/ja）はリダイレクトエラーで取得できず、英語版で確認した。日本語UI上の正式なボタン名は未確認。
- Free プランで AI機能つきアーティファクトを作れるかの明示は見つからず（未確認）。
- 「アプリとしてインストール」機能は Anthropic 公式ページでは未確認（note の二次情報のみ）。
- Pro の日本円価格（税込）は未確認。

## 2. ChatGPT Canvas／Gemini Canvas／Google AI Studio Build／Opal

### Takeaway
公式で確認できたのは Google AI Studio の Build（アプリ生成→共有→Cloud Run 公開）だけ。Gemini Canvas は二次情報のみ、ChatGPT Canvas と Opal は今回確認できなかった。

### Cited Findings
- Google AI Studio の Build モード：プロンプトから作成、ギャラリーのアプリをリミックス、GitHub プロジェクトの取り込みができ、チャットで修正を依頼できる — [Build apps in Google AI Studio](https://ai.google.dev/gemini-api/docs/aistudio-build-mode)
- アプリは既定で非公開。他のユーザーと共有でき、共有された人はコードを見てフォークできる。共有アプリの利用は作成者の利用上限を消費し、有料モデルを使うと費用が発生しうる。APIキーはサーバー側のシークレットとして保存され、クライアント側コードに含まれない — [同上](https://ai.google.dev/gemini-api/docs/aistudio-build-mode)
- 公開（デプロイ）：Cloud Run の URL が発行される。「Starter Tier」は対象アカウントなら Google Cloud プロジェクトや請求先アカウントなしでフルスタックアプリを2つまで公開可（対象になるかは保証されない）。それ以外は Cloud プロジェクトの紐付けと課金有効化が必要 — [Deploying from AI Studio](https://ai.google.dev/gemini-api/docs/aistudio-deploying)
- （二次情報）Gemini Canvas は「共有とエクスポート」から g.co/gemini/share の公開リンクを作れる。共有ページは作成時点の内容で固定。Workspace アカウントでは管理者がリンク共有を許可していないと使えない場合がある — [coplus-one 解説](https://coplus-one.jp/gemini-canvas/)

### Inferences
- Claude Artifacts は「作成者の負担なし・利用者持ち」、AI Studio は「作成者の上限を消費」と、AI機能つきアプリの費用負担の向きが逆。読者に説明する価値のある違い。
- 会社の Google Workspace アカウントは管理者設定で共有が塞がれていることがあり、「会社で試したら共有できなかった」は典型的なつまずきになりうる。

### Gaps
- ChatGPT Canvas（コード実行・共有・無料枠）：公式ヘルプを確認できず（未確認）。
- Gemini Canvas：Google 公式ヘルプでの確認なし。無料アカウントでの範囲は未確認。
- Opal：日本での提供状況・日本語対応・無料枠とも未確認。
- AI Studio の無料利用枠の具体的な数値は未確認。

## 3. バイブコーディング系ツール（Lovable / Bolt.new / v0 / Replit / Cursor / Claude Code）

### Takeaway
各社の公式料金ページは今回確認できておらず、以下はすべて第三者記事の数字（情報源間で食い違いあり）。noteに数字を書くなら公式ページでの再確認が必須。

### Cited Findings（すべて第三者情報・公式未確認）
- Lovable：無料は1日5クレジット・月30上限、日次は繰り越し不可。Pro 月25ドル、Business 月50ドル。無料ではカスタムドメイン・バッジ削除・コード編集/ダウンロード不可との記述 — [spiritt.ai (Nov 2026)](https://spiritt.ai/resources/guides/lovable-pricing)、[runnerai.com](https://www.runnerai.com/blog/is-lovable-free)
- Bolt.new：無料は1日30万トークン・月100万トークン、Bolt ブランド表示つき。Pro 月25ドル — [dev.to 比較記事](https://dev.to/devtoolpicks/lovable-vs-bolt-vs-replit-vs-v0-in-2026-best-vibe-coding-tool-for-solo-developers-d88)
- v0：無料クレジット5ドルが「毎月」とする記事と「新規ユーザーへの1回限り＋1日7メッセージ」とする記事があり食い違う — [memberstack](https://www.memberstack.com/blog/vibe-coding-platform-pricing---what-will-vibing-cost-you); 食い違い [appypie](https://www.appypie.com/blog/?p=2795933)
- Replit：無料 Starter は公開アプリ1つ（30日で失効）。Core 月20ドル — [allaboutcookies.org](https://allaboutcookies.org/replit-pricing)
- note 上では「Claude Code は月額20ドル（Pro）で使える」「月3,000円払う覚悟」といった記述が流通 — [べる note](https://note.com/belleroom/n/n1d0c42e3084d)

### Inferences
- これらは英語UI・ドル課金・クレジット制が中心で、「日本語で、月額の追加負担なく」という読者には、Claude Artifacts か スプレッドシート＋GAS の方が入口として敷居が低い（推論）。
- 無料枠は「試作1本で尽きる」水準の記述が多く、「無料でどこまで」を実測して示せば差別化になる。

### Gaps
- 6ツールとも公式料金ページ未確認。日本語UI対応の有無も未確認。
- Cursor の無料プラン、Claude Code が含まれるプランの公式確認なし。

## 4. Google スプレッドシート＋GAS の制約

### Takeaway
個人の無料 Google アカウントでも、1回の実行6分・トリガー合計1日90分の範囲で家計簿・備品台帳・顧客リスト・日報集計は十分作れる。データがスプレッドシートに残るので「データが消える」問題が起きにくいのが最大の利点。

### Cited Findings
- 上限（個人 gmail.com ／ Workspace）：スクリプト実行時間 6分/回（両方）、トリガー合計実行時間 90分/日 ／ 6時間/日、トリガー数 20/ユーザー/スクリプト、URL Fetch 20,000回/日 ／ 100,000回/日、メール宛先 100件/日 ／ 1,500件/日、同時実行 30/ユーザー、プロパティ値 9KB — [Quotas for Google Services](https://developers.google.com/apps-script/guides/services/quotas?hl=en)
- ウェブアプリ：`doGet` か `doPost` を持ち、HtmlOutput か TextOutput を返す必要がある。実行ユーザーは「自分として実行」か「アクセスしたユーザーとして実行」を選ぶ — [Web Apps](https://developers.google.com/apps-script/guides/web?hl=en)
- 注意点：`/dev` のテストURLは編集権限者のみ・開発用。所有権を共有ドライブや別ドメインに移すとウェブアプリが止まる（再デプロイで復旧）。OAuth トークンをクライアント側に送らないこと — [同上](https://developers.google.com/apps-script/guides/web?hl=en)

### Inferences
- 「自分として実行＋全員アクセス可」にすると、URLを知る誰でも作成者の権限でシートを読み書きできる構成になりうる。顧客データを扱うなら公開範囲の選び方を必ず説明すべき（推論。公式ページで選択肢の文言は未確認）。
- AIにコードを書かせ、貼り付ける先がスプレッドシートという構成は、追加費用ゼロで保存先が明確なので、会社員の最初の1本に最も向く。

### Gaps
- 「アクセスできるユーザー」選択肢（自分のみ／Googleアカウント全員／全員）の公式文言は取得できず未確認。
- 会社の Workspace で GAS やウェブアプリ公開が管理者に制限される場合の公式説明は未確認。

## 5. LINE公式アカウント＋Messaging API

### Takeaway
無料のコミュニケーションプランは月200通までだが、相手のメッセージに返す「応答メッセージ（Reply API）」は通数にカウントされない。つまり「聞かれたら答える」自動応答・予約受付は無料枠のまま作れ、こちらから送る一斉配信・リマインドだけが200通を消費する。

### Cited Findings
- 料金（税別）：コミュニケーションプラン 月0円・無料200通・追加不可（開設時の既定）、ライト 月5,000円・5,000通・追加不可、スタンダード 月15,000円・30,000通・追加は従量（〜3円/通） — [LINE公式アカウント料金プラン](https://www.lycbiz.com/jp/service/line-official-account/plan/)
- カウントされる：メッセージ配信（絞り込み・ステップ配信含む）、Messaging API の Push / Multicast / Broadcast / Narrowcast。カウントされない：LINEチャットの送受信、応答メッセージ、あいさつメッセージ、Messaging API の Reply API — [同上](https://www.lycbiz.com/jp/service/line-official-account/plan/)
- 通数は「送信対象となった人数」で数える。1リクエスト内のメッセージオブジェクト数は影響しない（例：4件を含むプッシュを5人に送ると5通） — [Messaging APIの料金 (LINE Developers)](https://developers.line.biz/ja/docs/messaging-api/pricing/)
- （二次情報）note 上で GAS をウェブアプリとしてデプロイし、その URL を LINE の Webhook に設定する構成の解説が多数ある — [ChatGPTを使ったLINE Botの作成方法 (note)](https://note.com/oknw_pool/n/n4e3c083971a0)、[AI仕組み化ラボ note](https://note.com/ai_shikumi_lab/n/n0579f2ef3eeb)

### Inferences
- 「予約の前日リマインド」は Push なので通数を消費する。月200通＝毎日6〜7通が上限、という具体的な目安を示すと実用的。
- AIに返答文を作らせる bot は OpenAI 等の API 従量課金が別にかかり、APIキーの管理が必要になる。まずはAIなしのキーワード応答・予約記録（スプレッドシート保存）から始める方が安全。

### Gaps
- GAS で Webhook を受ける構成を LINE 公式が明示的にサポートしているかは未確認（広く使われているが公式記述は見ていない）。
- 必要アカウントの手順（LINE Business ID、LINE Developers コンソールでのチャネル作成）の公式ページは今回未取得。
- スタンダードプランの追加メッセージ段階料金表は画像のため未取得。

## 6. 個人情報・顧客データの注意

### Takeaway
公式に言えるのは、個人情報保護委員会の2023年6月の注意喚起（AIに個人情報を入力するときは利用目的の範囲内か確認、学習に使われないか確認）まで。自作ツールの安全管理措置の具体は今回未確認。

### Cited Findings
- 個人情報保護委員会は 2023-06-02 に「生成AIサービスの利用に関する注意喚起等」を公表 — [個人情報保護委員会](https://www.ppc.go.jp/news/press/2023/230602kouhou/)
- 個人情報取扱事業者が個人情報を含むプロンプトを入力する場合、利用目的の達成に必要な範囲内か十分確認すること。本人同意なく個人データを入力し、応答出力以外の目的で扱われる場合は法違反の可能性があるため、提供事業者が機械学習に利用しないこと等を確認すること — [注意喚起資料 (内閣府掲載PDF)](https://www8.cao.go.jp/cstp/ai/ai_team/6kai/shiryouchuuikanki.pdf)
- Claude 側の公式注意：共有ストレージ型のアーティファクトは入力が全員に見えるため、機微情報を入れる前に確認を — [Publish and share artifacts](https://support.claude.com/en/articles/9547008-publish-and-share-artifacts)

### Inferences
- noteでは「練習は架空データで」「実データは会社のルール確認後」「共有範囲を必ず絞る」の3点に絞って書くのが、法的断定を避けつつ実用的。

### Gaps
- ガイドライン（通則編）の安全管理措置、2023年以降の追加ガイダンス・法改正は未確認。
- 会社の情報を個人契約のAIに入れることの社内規程面は一般論のみで出典なし。

## 7. note.com の競合

### Takeaway
確認できた範囲では、主流は「Claude Code で非エンジニアがアプリを作る」体験談・入門で、価格は500円〜2,980円。無料部分は文章と設定画面のスクショが中心で、完成アプリを動画・GIF・触れるデモで見せている例はほとんど無かった（LINE bot の1例のみ友だち追加リンクでデモ提供）。スキ数・購入数は取得できず、売れ行きの比較はできていない。

### Cited Findings（取得できた実例。スキ数・購入表示は全件「取得できず」）
| # | タイトル（著者） | 価格 | 公開 | 無料部分の見せ方 | 有料で渡すもの | URL |
|---|---|---|---|---|---|---|
| 1 | Claude Codeで非エンジニアが30分でWebアプリを作る5つの手順【完全実演付き】（だいじゅ） | 有料（価格未取得、有料部約5,000字） | 2026-03-28 | ToDoアプリ作成を時刻つき作業記録で文章説明。アプリ画面・動画・デモなし | 5ステップ手順とプロンプト雛形、エラー対応プロンプト、家計簿等の実例プロンプト、割り勘アプリの完全HTML、管理系ベースHTML | https://note.com/daijyu_dev/n/nedbb8296099d |
| 2 | ClaudeCodeのマジで世界一やさしい教科書【非エンジニア向け】（AI駆動塾） | 2,980円（月4,980円メンバーシップで読み放題） | 2026-02-20 | インストール〜基本操作をスクショ多数で。完成アプリやデモなし | 拡張機能（Skills, MCP 等）のチュートリアル、継続更新、Discord相談 | https://note.com/l_mrk/n/n435e046b6a67 |
| 3 | バイブコーディング副業完全ガイド（kmkmkm） | 500円（有料部1,734字） | 2026-03-28 | 文章のみ。スクショ・デモなし | 不明（手順・テンプレと示唆） | https://note.com/doraemongorian/n/nd4de3a879314 |
| 4 | 「バイブコーディング」入門 シリーズ（しおどめ） | 第1回無料、第2回・第3回 各980円 | 2026-06-02 | 完成アプリの提示なし。3ステップを文章で | 第2回：環境構築〜無料デプロイの10ステップ（画面キャプチャ付き）、第3回：収益化戦略と月収シミュレーション表 | https://note.com/shiodome_098/n/n6bfa3d609e2a |
| 5 | 【LINE × ChatGPT 完全解説】非エンジニアでもAIチャットボット開発（仲条高幸） | 2,200円（拡散で無料の選択肢あり） | 2023-04-14 | 設定画面スクショ、完成例の回答画面、解説動画案内、試せるLINE友だち追加リンク | ユーザー登録・ログ記録機能（スプシをDB化）、Udemy講座無料クーポン | https://note.com/njn0te/n/n2db544076e86 |
| 6 | 【vibe coding入門】コードが書けない人がClaudeでアプリを作る6ステップ（tatsuki） | 本文ほぼ無料、末尾のみ有料（価格未取得） | 未取得 | 文章中心。6ステップ、アプリ案10個（経費ログ、簡易CRM、予約フォーム等） | 末尾の追加資料（内容不明）。LINEグループ・コンサルへ誘導 | https://note.com/nobel/n/n8192ec07d689 |
| 7 | Claude Artifactsで自分専用アプリを5分で作る「神プロンプト」活用術（ナオヤ） | 無料（プロンプト3本＋特典15個は公式LINE登録で配布） | 2026-04-22 | 画像約12点（TODO、ダッシュボード、見積ツール等）。動画・デモなし | —（LINEリスト獲得型） | https://note.com/naoya_liberal_ai/n/n3d6032888391 |
| 8 | LINE公式×AIで自動返信を構築する完全手順（AI仕組み化ラボ） | 無料（特典はメール登録で配布） | 2026-05-09 | 3方式比較、GAS＋OpenAI の手順、スクショ | —（メールリスト獲得型） | https://note.com/ai_shikumi_lab/n/n0579f2ef3eeb |
| 9 | 非エンジニア主婦のClaude Codeの始め方（べる） | 無料表示（有料表記見当たらず） | 2026-07-04 | 完成アプリの画面なし。始め方・最初のプロンプト・つまずき5つ | — | https://note.com/belleroom/n/n1d0c42e3084d |
| 10 | Claudeのアーティファクトをアプリ化するには？配る前の3つ（スマートエイト） | 不明 | 2026-11-25 | 文章中心 | — | https://note.com/smart_eight/n/n433734dee5a2 |

- 検索で見つかったが中身未取得の関連記事（価格・有料無料は未確認）：[Claude Codeで10分アプリを作る方法（丸田真之）](https://note.com/link1919/n/n0c83e7d35662)、[非エンジニアの私がClaude CodeだけでWebアプリを作った話（Koji）](https://note.com/koji_workdesign/n/n6d575819beab)、[漫画好きがClaude Codeで本棚アプリを作った話【期間・費用も全公開】（モンブラン）](https://note.com/montbranc_8122/n/n318addfcad4c)、[非エンジニアがVibe Codingを試してみた（小阪勇汰）](https://note.com/yuta3594/n/n56928765b73f)、[Claude ArtifactsでダッシュボードUI作成（あいラボ）](https://note.com/ai_labo26/n/n5f04b372e54a)、["非エンジニア"がGASを使って、LINEBotとスプレッドシートで自動集計シート作成（SOTO）](https://note.com/sotosun/n/n84c6f8dcd519)
- note 外の同テーマ：リベシティのライブラリに「事務職がプログラミング知識ゼロで Claude と対話しスマホアプリを作り Netlify で公開」という記事（2026-03-28） — [リベシティ](https://library.libecity.com/articles/01KMSDE7N042BSCZFSSRVR81EJ)

### Inferences（競合に無い切り口の材料）
- 競合の重心は「Claude Code（黒い画面・環境構築あり）」と「副業で稼ぐ」。Claude の通常チャット（Artifacts）やスプレッドシート＋GASで「自分の仕事・家計を楽にする」に絞った有料noteは、今回の取得範囲では見当たらなかった。
- 無料部分で完成アプリを「触らせる」競合がほぼ無い。公開リンク（Artifacts はアカウントなしで開ける場合がある）やLINE友だち追加で、買う前に完成品を触れるようにすれば「こんなのが作れたらどうしますか？」の訴求が最も強くなる。
- 競合は「作るところ」で終わり、「どこにデータが残るか」「誰に見えるか」「会社で使ってよいか」「壊れたときの直し方」を扱っていない。ここを各アプリごとに1行で示すのが差別化候補。
- 価格帯は500〜2,980円で、1,000円は中央付近。980円の競合は「手順＋画面キャプチャ」、2,000円超は「コード/テンプレ配布＋特典（講座クーポン、コミュニティ）」という傾向（サンプル10本程度からの推論）。
- 無料記事でプロンプトを配ってLINE/メール登録へ誘導する型が複数ある。プロンプトだけでは有料の価値になりにくく、「用途別の完成見本＋コピペ指示文＋つまずき対処」のセットが必要。
- 4テーマ（家計簿・社内管理・CRM・公式LINE）を1本で横断する記事は確認範囲では無かった。「同じ頼み方の型で4つ作れる」という構成は独自性がある。

### Gaps
- スキ数・購入数表示は全件取得できず。note の内部APIでの一括取得を試みたが、検索APIは Forbidden、続く取得は実行環境の自動モードに「不正アクセスの恐れ」として遮断されたため中止した。売れ筋の順位づけは未実施。ブラウザで note 内検索（有料のみ・人気順）を目視確認する必要がある。
- 価格を確認できた有料noteは5本（#2〜#5 と #1 は有料だが価格未取得）。依頼の「10〜15本」に対し、有料として確定したのは6本にとどまる。
- 「GAS テンプレ配布」「LINE 予約システム」の有料noteは検索で実例を見つけられなかった（存在しないとは言えない）。
- Brain、Tips、ココナラ等 note 以外の販売先は未調査。

## 8. 非エンジニアがAIでアプリを作るときの失敗

### Takeaway
裏づけが取れたのは「公開範囲・認証情報の漏えい」と「公開取り消しでデータ消失」。「直せなくなる」は解説記事レベルの指摘にとどまる。

### Cited Findings
- データが消える：Claude のレガシーアーティファクトは、公開を取り消すと個人・共有ストレージのデータが完全に削除され、再公開もできない — [Publish and share artifacts](https://support.claude.com/en/articles/9547008-publish-and-share-artifacts)
- 見られたくないものが見える：共有ストレージ型は開いた全員に入力が見える — [同上](https://support.claude.com/en/articles/9547008-publish-and-share-artifacts)
- 漏えい事例（報道）：Lovable の API に認可不備があり、無料アカウントから他人のプロジェクトのソースコードやデータベース認証情報に到達できたと 2026-04-20 に研究者が公表。3月3日に報告済みで、新規プロジェクトのみ修正されたと報じられた — [The Next Web](https://thenextweb.com/news/lovable-vibe-coding-security-crisis-exposed)
- バイブコーディング製アプリが機微データを露出しているとの報道。Lovable は調査中、Replit CEO は研究者の通知が24時間前だったと反論 — [Axios (2026-05-07)](https://www.axios.com/2026/05/07/loveable-replit-vibe-coding-privacy)
- APIキー：Google AI Studio は公式に「キーはサーバー側シークレットに保存し、クライアント側コードに含めない」設計と説明。GAS 公式も OAuth トークンをクライアントに送るなと警告 — [AI Studio Build](https://ai.google.dev/gemini-api/docs/aistudio-build-mode)、[GAS Web Apps](https://developers.google.com/apps-script/guides/web?hl=en)
- 公開できない：AI Studio の無料公開枠（Starter Tier）は対象アカウントのみ・2本まで。Replit 無料の公開アプリは30日で失効（第三者情報） — [AI Studio deploying](https://ai.google.dev/gemini-api/docs/aistudio-deploying)、[allaboutcookies.org](https://allaboutcookies.org/replit-pricing)
- 直せなくなる（解説記事の指摘）：機能を足すほど保守が難しくなる、大きな変更の前に動く版を保存する、社内・個人・少人数向けにとどめる、との注意 — [tatsuki note](https://note.com/nobel/n/n8192ec07d689)
- GAS の所有権移動でウェブアプリが止まる — [GAS Web Apps](https://developers.google.com/apps-script/guides/web?hl=en)

### Inferences
- 失敗の多くは「作る」より「公開・保存・共有」の段階で起きる。noteに「公開前チェック5項目（誰が開けるか／データはどこか／消える操作は何か／鍵を貼っていないか／元に戻せるか）」を付けると競合に無い実用パートになる。

### Gaps
- Replit のデータベース削除事故の一次情報は未確認。
- 失敗の頻度を示す統計は信頼できるものを見つけられなかった。
