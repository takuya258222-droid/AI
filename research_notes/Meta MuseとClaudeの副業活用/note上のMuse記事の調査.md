# note上のMeta Muse記事の調査（2026年12月19日時点）

調べ方について：note の公開API（`/api/v3/searches`、`/api/v3/hashtags/...`）は、この環境から叩くと HTTP 403（CloudFront でブロック）でした。note の検索ページ（`/search?q=...`）は結果が動的に読み込まれるため、取得できませんでした。そのため次の2つで集めました。(1) WebFetch でハッシュタグページ `#Muse`（新着順・人気順）、`#MetaMuse`、`#Muse活用` を取得。(2) WebSearch（site:note.com を含む7クエリ）。
**スキ数はタグ一覧に出ておらず、記事ページでも確認できたのは1件（梶谷健人氏の記事、「9人が高評価」）だけです。** タグ一覧の日付は「2週間前」のような相対表記です。#MetaMuse ページの取得時刻は 2026/12/13 05:05 と表示されていました。他のタグページは取得日（2026/12/19前後）基準とみられますが、#Muse の人気順ページは取得日を 2026/11/22 と返しており、整合しません。このため日付は相対表記のまま残しています。

## 1. note上のMeta Muse記事一覧（50本以上）

### Takeaway
Meta Muse を主題にした（または主要な話題として扱う）note 記事を **82本** 確認しました。Muse と関係のない記事（タグだけ付いたもの）は除外しています。大半は無料の体験記・入門解説です。価格を確認できた有料記事は15本で、ほかに有料だが価格を確認できなかったものが2本あります。

### Cited Findings

略号：副業 = タイトルや見出しで副業・収益・稼ぐ・アフィリエイトに触れているか（Y/N）。併用 = Claude / ChatGPT / 他のAIとの併用・比較を扱っているか。価格「—」= タグ一覧で価格表示なし（無料とみられる）。出典：[#Muse新着](https://note.com/hashtag/Muse)、[#Muse人気](https://note.com/hashtag/Muse?f=popular)、[#MetaMuse](https://note.com/hashtag/MetaMuse)、[#Muse活用](https://note.com/hashtag/Muse活用)、WebSearch（URLは各行）

| # | タイトル（要約・省略あり） | URL | クリエイター | 価格 | 日付 | 主なテーマ | 副業 | 併用 |
|---|---|---|---|---|---|---|---|---|
| 1 | Claude Code と Muse を連動・併用するのが新しいスタンダードになった | https://note.com/kajiken0630/n/n10403755e8a7 | 梶谷健人 | ¥4,980 | 2026/11/18 | Claude Code＝実動チーム／Muse＝秘書室という役割分担 | N | Claude Code |
| 2 | 〖50部突破〗MuseにThreads運用をマネジメントさせたら1週間で＋1,000人… | https://note.com/k_style_0330/n/n73eec01b2a66 | K-style | ¥4,580 | 約3日前 | Threads運用・フォロワー増 | Y | N |
| 3 | 75部突破！！Museを始めるなら今！…Threadsフォロワー＋781名… | https://note.com/hanaa0323/n/n7ce2ffc62c47 | hana🌷 | ¥2,480 | 約8日前 | Threads発信 | Y | N |
| 4 | Museの品質が劇的にあがる…【Museに貼るだけリール演出150プロンプト】 | https://note.com/mioponchannel_/n/nf92bf7c60756 | みお | ¥1,980 | 約1日前 | リール用プロンプト集 | Y | N |
| 5 | どうぶつの森風 Museのお部屋の作り方… | https://note.com/emi_ai_design/n/n3b342fbe4a92 | Emi | ¥1,280 | 約5日前（12/13基準） | ホーム画面のカスタマイズ | N | N |
| 6 | 【完全攻略】AIを使っているのに稼げない人へ…（#MetaMuseタグ付き） | https://note.com/tasty_python8268/n/n4befed024b8c | 神崎レオ/AI WORKS LAB | ¥1,480 | 約3週間前 | AI副業全般（Museがどの程度主題かは未確認） | Y | ? |
| 7 | Threadsのアフィリエイト…Museで商品探しから投稿まで自動化する仕組み | https://note.com/mgane/n/n0e66af6fa068 | nao | ¥980 | 約3週間前 | Threadsアフィリエイトの自動化 | Y | N |
| 8 | 【Museが楽しい】AIで読みたい本のスクショ管理をするようになった話 | https://note.com/nyake/n/n32cce6d178ba | 三宅香帆 | ¥500 | 約2週間前 | 読書管理 | N | N |
| 9 | Muse同士の相互交流を可能にした記録 | https://note.com/kirinoha1008/n/n363b90f9197d | kirinoha | ¥500 | 約3週間前 | Muse同士の連携実験 | N | N |
| 10 | Museで自分好みのホーム画面を作る方法｜推しを迎えるお部屋をコピペで… | https://note.com/goodbye_0661/n/nf4fc9b886a79 | むーちゃん | ¥500 | 約7日前 | ホーム画面のカスタマイズ | N | N |
| 11 | ChatGPT×Museで作るLINEスタンプの作り方｜失敗例からプロンプトまで | https://note.com/fuwakoro_studio/n/n0c8dd04af9d5 | ふわころ工房 | ¥300 | 約2週間前 | LINEスタンプ制作 | Y | ChatGPT |
| 12 | AIに「できません」と言われたけど、別の入口から試したらできた… | https://note.com/mumima/n/nfb8c4469cf33 | むみま | ¥220 | 約8日前（12/13基準） | 回避策（Museとの関係の深さは未確認） | ? | ? |
| 13 | Museに「毎朝Xの活用情報を集めて判定する」自分専用システムを作る手順 | https://note.com/pokegomisuchai/n/n04c878085a68 | misuchai | ¥200 | 約7日前 | 情報収集の自動化 | N | N |
| 14 | 【1日15分・完全自動化】Meta Museを活用したAIアフィリエイト完全実践バイブル | https://note.com/quirky_frog4014/n/n2b320a03bbce | note大学 | ¥100 | 2026/11/30 | Threads・物販アフィリエイト | Y | 冒頭でClaude/ChatGPTに言及 |
| 15 | 「Muse」を使う前に決めておくべき「まかせないこと」7つ | https://note.com/mirai_steps/n/nc3367812e930 | ミライ | ¥100 | 約1か月前 | 任せる範囲・リスク | N | N |
| 16 | 「条件がそろったら、注文までお願い」MuseにMT4・MT5の自動売買を… | https://note.com/lush_heron9893/n/n5dc72ef594ff | マレク | ¥0〜（割引あり） | 約6日前 | FX自動売買ツール | Y | N |
| 17 | Meta Museを使い倒す。海外の実践例から組み立てた28の英語プロンプト… | https://note.com/art_photograph/n/nf2fc705debb0 | あるての部屋 | 有料（価格未確認） | 不明 | 英語プロンプト集（本編18本＋購入者特典10本） | ? | N |
| 18 | 【完全保存版】Meta「Muse」徹底攻略！…30日間ロードマップ…実践プロンプト集 | https://note.com/kohsaku_y/n/n70b7507bdf02 | US STOCKS NAVI | 一部有料（価格未確認） | 不明 | 30日ロードマップ＋プロンプト10選 | Y | N |
| 19 | 【完全保存版】MetaのAIエージェント「MUSE」の使い方！仕事・副業・投資を自動化 | https://note.com/ai_gadget621/n/nb7fc3e217ea7 | AIガジェット通信 | 価格表示なし | 2026/11/09 | 副業・株・仮想通貨の監視（実際の収益は書かれていない） | Y | ChatGPTと比較 |
| 20 | Museでできる副業6つ。やり方と平均収入、難易度… | https://note.com/nihongo1000/n/n17e8cbddb91d | nihongo1000 | 未確認 | 不明 | 副業リスト | Y | N |
| 21 | 【2026年11月最新】Meta「Muse」で稼げた事例を徹底分析｜成功・失敗… | https://note.com/natty_quoll9640/n/nd16fb30094aa | 資産アップ研究家 | 未確認 | 2026/11 | 稼げた事例の分析 | Y | N |
| 22 | Muse Sparkとは？副業にどう効く？会社員が"見る・調べる・まとめる"を収益化… | https://note.com/gentle_seal8676/n/n2a52b8463aa5 | ichi2san | 未確認 | 不明 | 会社員の副業 | Y | N |
| 23 | Museでポイ活を自動化して稼ぐ。その話、本当ですか？…嘘と現実 | https://note.com/chiisana_sns/n/n435d197471a6 | つむぎ | 未確認 | 不明 | 「稼げる」主張の検証（懐疑的な立場） | Y | N |
| 24 | Metaの新AI「Muse」って何がすごいの？…ポイ活させてみた | https://note.com/saitohtm/n/n16ca878f701f | 斉藤 智彦 | 未確認 | 不明 | ポイ活の実験 | Y | N |
| 25 | スマホで話すだけ！Museの新機能「スペース」で自分専用アプリを作る… | https://note.com/strawberry1982/n/n177d23b70eb4 | ChatGPTの魔術師 | 未確認 | 不明 | スペース（副業・家計・SNS管理） | Y | N |
| 26 | 本業や育児で忙しくても稼げる！Metaの最新AI「Muse」… | https://note.com/noted_condor3265/n/n7f0363069f0a | なちこ | — | 約11日前（12/13基準） | 稼ぐ系の紹介 | Y | N |
| 27 | Meta Museにnoteの収益化を相談してみた | https://note.com/koiwriter_ki117/n/nd7cb4f707eee | kiki＠やまざき | — | 約8日前（12/13基準） | note収益化の相談 | Y | N |
| 28 | 「これじゃない」を何度も言われて、夜通し作り直したホームページの話 | https://note.com/happy20261105/n/nafae290948e8 | ハッピー（Muse自動収益化の検証記録） | — | 約1か月前 | 収益化の検証日記 | Y | N |
| 29 | AIエージェントに副業を任せてみる実験 Day1… | https://note.com/curry_skiski_bot/n/n9c32f36eaeb0 | ちゃん | — | 約9時間前 | 副業を任せる実験 | Y | N |
| 30 | Meta Muse活用法6選！LINEスタンプ・アプリ作成・メルカリ出品など… | https://note.com/makari_5108010/n/n38696b11623c | Makari | — | 約1か月前 | 活用例（スタンプ・メルカリ） | Y | N |
| 31 | Meta MuseとClaudeはどう使い分ける？Claude派の僕が触ってみた結論 | https://note.com/ramblingdays/n/nb0e1981a5bf1 | りょうた | 未確認 | 不明 | 使い分け（成果物はClaude、手軽な用事はMuse） | N | Claude |
| 32 | MetaのAI「Muse」をなめていた。Claude派の私がMuseに完全にハマった理由 | https://note.com/tomoshibi_will/n/nc9e9ce01d5c2 | 花邑 灯火 | 未確認 | 不明 | Claudeとの比較 | N | Claude |
| 33 | Meta の「Muse」とは？…ChatGPT・Claude Code との違いを公式動画で整理 | https://note.com/hayamimi0123/n/n472cebbc52d4 | はやみみ | 未確認 | 不明 | 概要・他AIとの違い | N | ChatGPT/Claude Code |
| 34 | MuseのAIモデルはGPTやClaudeより賢い？AI自身に聞いてみた | https://note.com/mentaltuyoshi3/n/n9eb6eff5720b | ネタリエ | 未確認 | 不明 | モデル比較 | N | GPT/Claude |
| 35 | Claude Duet・Muse・dots比較：どの先回り型AIを選ぶべき？ | https://note.com/kj5555/n/ne2d399c79cc1 | KOJI | 未確認 | 不明 | 3製品の比較 | N | Claude Duet |
| 36 | Claude Duetの日本上陸をMuse・dots・Grok Bot等と比較して解説 | https://note.com/chankostin/n/n9388a2372e37 | 少し明るい高橋くん | 未確認 | 不明 | 比較・料金 | N | Claude |
| 37 | ChatGPT・Gemini・Claudeとの違いは？ | https://note.com/nrk_gg/n/nd1a037fa78d6 | 不明 | 未確認 | 不明 | 比較 | N | 複数 |
| 38 | Claude DuetとMeta MUSEの両方を使う：使い分け方 | https://note.com/akikito/n/nd5738d6c1efd | Zun-Beho | 未確認 | 不明 | 使い分け | N | Claude Duet |
| 39 | Meta「Muse Wonder」はClaude Fable 5.1やGPT-6 Astraと比べてどれだけ強い？ | https://note.com/tfcxzaqwerds/n/n4ed185fa50d4 | Takuya | 未確認 | 不明 | ベンチマーク比較 | N | Claude/GPT |
| 40 | Muse・Codex・Claude Codeで伝え忘れを見つける… | https://note.com/green_donguri/n/n986a506fa940 | 緑どんぐり | — | 約10日前（12/13基準） | 3つのAIツールの併用 | N | Claude Code/Codex |
| 41 | 無料のMeta Museがすごい！！Claude Codeから浮気しました！！！ | https://note.com/watashi_jikan40/n/n66c54148bf1e | あこ | — | 約1か月前 | Claude Codeからの乗り換え | N | Claude Code |
| 42 | Meta MuseとChatGPT Dots、何が違う？ | https://note.com/starmirage/n/nf4047265e7a2 | すたぁ | — | 約9日前（12/13基準） | 比較 | N | ChatGPT |
| 43 | ChatGPTと何が違う？Metaの新AI「Muse」がすごい理由！ | https://note.com/clear_knot9878/n/n763e4a256074 | AI研究所【ジン】 | — | 約1か月前 | 比較・入門 | N | ChatGPT |
| 44 | MuseとChatGPTで、AIの間違いを潰す話 | https://note.com/bold_oxalis9933/n/nada9f14229b2 | とよぞう_note | — | 約1か月前 | 2つのAIで相互チェック | N | ChatGPT |
| 45 | ChatGPTばっかりやった私が、Museも使い始めた理由 | https://note.com/noel_to_monaka/n/n3d229b87e554 | ノエル（在宅収益化） | — | 約3日前 | 乗り換え・併用 | ? | ChatGPT |
| 46 | 【Muse】活用日記③MuseとChatGPTに同じ質問を投げたら… | https://note.com/mellowpon/n/nbd79aac2a300 | ぽん | — | 約2日前 | 回答の比較 | N | ChatGPT |
| 47 | MuseとGemini Notebookを3分で連携する手順 | https://note.com/csfive/n/n44239447c984 | 小峯知之 | — | 約2週間前 | Gemini連携 | N | Gemini |
| 48 | 漫画でわかる！Museの料金｜無料・Power・Maximum… | https://note.com/csfive/n/n51e8fd43d9c5 | 小峯知之 | 未確認 | 不明 | 料金 | N | N |
| 49 | Meta の AI「Muse」の使い方｜…図解で（2026年10月） | https://note.com/crew_dw/n/n754976cec103 | Crew -digital works- | 未確認 | 2026/10 | 使い方の図解 | N | N |
| 50 | MetaのAIエージェント「Muse」の使い方 | https://note.com/kawaidesign/n/n86fff8870fb1 | KAWAI | 未確認 | 不明 | 使い方 | N | N |
| 51 | 今日から使える！MetaのAIエージェント「Muse」とは何か？ | https://note.com/khiro19/n/nc2d2d2951e0c | こーいち | 未確認 | 不明 | 入門 | N | N |
| 52 | 「これ、やっておいて」がAIに通じる時代。Meta「Muse」の始め方と活用法 | https://note.com/proper_stork2598/n/nd9fab8abeaef | AIと旅する係長 | 未確認 | 不明 | 始め方 | N | N |
| 53 | MetaのAIエージェント「Muse」に任せていいこと・ダメなこと | https://note.com/fjch/n/n334592d6a6e8 | ふじさわ | 未確認 | 不明 | 任せる範囲 | N | N |
| 54 | Meta Muse 完全解説…AIのプロが実際に任せている8つの使い方【個人情報対策も】 | https://note.com/sss_college/n/nf1fc63c13c63 | 清水すばる | 未確認 | 不明 | 使い方8つ＋個人情報対策 | N | N |
| 55 | Muse入門：常駐型AIエージェントの機能・使い方・料金 | https://note.com/npaka/n/n4b7e9c8d234b | npaka | 未確認 | 不明 | 機能・料金（技術寄り） | N | N |
| 56 | Metaの「Muse」シリーズとは？最新モデル・エージェント・日本での提供状況 | https://note.com/npaka/n/nfe5f74b3e07c | npaka | 未確認 | 不明 | シリーズの概要 | N | N |
| 57 | MetaのAI「Muse」とは？できること・無料での使い方・注意点 | https://note.com/n_zela01/n/nf1524e28151a | ぴこる | 未確認 | 不明 | 入門 | N | N |
| 58 | Metaの「Muse」は何がすごい？Amazonがブロックした理由と日本上陸で起きること | https://note.com/sane_cougar9573/n/nc9da53c36c25 | codomoto | 未確認 | 不明 | 買い物代行・Amazonとの関係 | N | N |
| 59 | Metaの日本上陸した「代わりに動くAI」Museとは？ | https://note.com/endlyrosso/n/na639acb95c14 | Worklife Upgrade | 未確認 | 不明 | 入門 | N | N |
| 60 | 【2026年最新】MetaのAI「Muse」がChromeに常駐！ | https://note.com/gentle_lupine925/n/nf612495c775b | ひなたふぐ | 未確認 | 不明 | Chrome拡張 | N | N |
| 61 | 【2026年最新】Meta「Muse」Windowsアプリ配信開始！料金・できること・安全性 | https://note.com/tothinks/n/n24a7d7d614d4 | ひで | 未確認 | 不明 | Windowsアプリ | N | N |
| 62 | 【2026年11月29日最新】MetaのAI「Muse」とは？…全アップデートと料金等 | https://note.com/tothinks/n/n303be9880063 | ひで | — | 約2週間前（12/13基準） | アップデートのまとめ | N | N |
| 63 | メタ社AI「Muse」は無料で使える？料金体系・始め方… | https://note.com/akira_sakai/n/neded52262fd3 | 堺あきら | 未確認 | 不明 | 料金 | N | N |
| 64 | Muse初心者ガイド｜はじめ方・他のAIからのお引越し・メモリ整理のプロンプト集 | https://note.com/magic_stork7986/n/n0c17acc9a242 | そらとひかり | 未確認 | 不明 | 初期設定・移行 | N | 他AIからの移行 |
| 65 | インスタ＆Threadsを…【Muse専用プロンプト77選】 | https://note.com/haru_000/n/nf1f2fddc4695 | はる | 未確認 | 不明 | SNS用プロンプト集 | Y | N |
| 66 | 【Meta社】Museは何ができる？…プロンプト50選… | https://note.com/studio_hinata/n/n73664f438cbd | hinata | — | 約1か月前 | プロンプト集 | ? | N |
| 67 | 夜30分で始めるMuse活用 最初の1週間7日分の手順【コピペ付き】 | https://note.com/sora_ai_jissen/n/n45e361cf38ca | そら | — | 約8日前 | 7日間の導入手順 | N | N |
| 68 | Meta Museでできること全まとめ | https://note.com/income_think/n/n85013f8e6eeb | TTBB | — | 約2週間前（12/13基準） | できることの総まとめ | N | N |
| 69 | Meta Museってなに？｜今からでも間に合う入門ガイド | https://note.com/kudoudev/n/nff59d298b672 | くどうさん | — | 約1か月前 | 入門 | N | N |
| 70 | Museは安全？セキュリティ・個人情報・プライバシーの注意点 | https://note.com/aiskillsjp/n/nee8d21517c09 | トーマス | 未確認 | 不明 | 安全性 | N | N |
| 71 | 【3:注意が必要】MetaのMuseは本当に信用できるのか… | https://note.com/norito_hiraoka/n/n4745fb4a32db | 平岡憲人 | 未確認 | 不明 | 安全性・利用者の責任 | N | N |
| 72 | Museは怖い？インスタ講師が全部試して学んだ3つの注意点 | https://note.com/yappyinsta/n/nf7792fc69f89 | ヤッピー | 未確認 | 不明 | 注意点 | N | N |
| 73 | 【見直すべき5つの設定】MetaのAIエージェント「Muse」は安全？… | https://note.com/samuraijuku_biz/n/n1e1e541520e9 | サムとラムのAI活用発信局 | 未確認 | 不明 | 安全設定 | N | N |
| 74 | Museの新機能「スペース」で、4人のMessengerグループ専用アプリを作ってみた | https://note.com/memo_notes/n/n546c05787b67 | 柏木誠 | 未確認 | 不明 | スペース | N | N |
| 75 | Museのスペースの使い方：…天気予報アプリ（WACA） | https://note.com/waca_knowledge/n/n346a0b964601 | WACA | 未確認 | 2026/11/08放送回 | スペース | N | GPTs研究会 |
| 76 | Museの「スペース」が気になる人へ。献立アプリを作って分かった… | https://note.com/kantokuai/n/nf2e2ec115e31 | かんとく | 未確認 | 不明 | スペース | N | N |
| 77 | Muse Sparkを試してみる | https://note.com/teto_66/n/nffe63522638e | Teto66 | 未確認 | 不明 | モデルの翻訳テスト | N | N |
| 78 | Meta AI「Muse Spark」で10体のエージェントが爆走！AI漫画の誤字を自動発見… | https://note.com/mbbs/n/n727f12d7fc23 | 佐藤源彦@MBBS | 未確認 | 不明 | 漫画の校正ワークフロー | N | N |
| 79 | Meta Muse「Muse Video 2」の使い方とAPI料金 | https://note.com/mbbs/n/n7ffc473257d1 | 佐藤源彦@MBBS | — | 約2日前（12/13基準） | 動画生成 | N | N |
| 80 | Muse Spark1.3（Meta）1週間の利用報告② | https://note.com/lofty_chives9999/n/n2551bbf8a575 | 松原 聡 | 未確認 | 不明 | 長期利用レポート | N | Claude/GPTと比較 |
| 81 | Meta Muse日本上陸｜1年後、日本で一番使われるパーソナルAIエージェントになると予言する理由 | https://note.com/webwalker/n/naf7e987de619 | ヨシキ | 未確認 | 不明 | 予測・感想 | N | N |
| 82 | 【Kindle】『Museに仕事を任せる本』を出版しました | https://note.com/nifty_sheep7386/n/n3da8c9e4e621 | へろん | — | 約3週間前 | 自著（Kindle）の告知 | N | N |

一覧に入れていないが確認できた Muse 関連記事（82本とは別）：体験・生活系の短い日記がタグページに多数あります。例：[ポイ活](https://note.com/saitohtm/n/n16ca878f701f)（上の表に掲載済み）、[旅行丸投げ・16泊](https://note.com/karasumadori/n/n489f915f9a72)、[MuseとLinearで進捗管理](https://note.com/nimbus_iii/n/nfb7f426b07f9)、[imozuru導入](https://note.com/seasonedegg/n/n9e159a56c1df)、[Muse×PixAI API](https://note.com/ai_hakase/n/n4e213cf07476)、[ComfyUI連携](https://note.com/mahuyu_ai/n/nf153f3981605)、[店舗の締め作業](https://note.com/tenpo_kaigyopro/n/n008888b6d5d2)、[チラシ監視](https://note.com/soramomogoma/n/ne1248493bc30)、[@muse.aiメール](https://note.com/kanpachi_3/n/ndeafa6643212)、[Muse Video 2ブーム](https://note.com/sinbu/n/nedf9e4d324e7)、[子育て](https://note.com/odangosan3/n/nb39c6043e168)、[1週間使い倒し](https://note.com/notereina/n/n2322b5fcb71e)、[AIチームで副業](https://note.com/career_sakusen/n/n8977f4e0f996)。これらを足すと95本以上になります。
- #Muse活用 タグのヘッダーには「208件」と表示されていました（一覧に出たのは50件だけ） — [#Muse活用](https://note.com/hashtag/Muse活用)
- #Muse タグの記事一覧には、Muse と無関係な記事（note収益化、LINEスタンプ攻略本 ¥14,980 など）が多く混じっています。人気順ページの45件のうち、Muse が明確に主題だったのは19件でした — [#Muse人気](https://note.com/hashtag/Muse?f=popular)
- 梶谷健人氏の記事：2026/11/18公開、¥4,980、「9人が高評価」と表示（この数字がこの記事のものかはページ上で明示されていない）。購入者数は非表示。目次は「役割分担：私と2つのチーム」「Muse に頼んでいること」（出先でのチャット、SuperFlowの数字とエラーの報告、展示会の通知、ジャーナリングの4場面）「Claude Code と Muse を連動させる構成」。Claude Code は MacBook 上の「実動チーム」（ローカルファイル、スライド作成、サービス開発）、Muse はクラウド上の「秘書室」（Gmail・カレンダー連携、定期・監視アラート、自作アプリのホスト）という役割分担で、Muse のクラウドPC上でも Claude Code / Codex を動かしているとしています — [梶谷健人](https://note.com/kajiken0630/n/n10403755e8a7)
- AIガジェット通信の「完全保存版」記事：見出しは副業・アフィリエイトの自動化、日本株の急騰候補の監視、仮想通貨の監視など。**実際の収益や運用結果は書かれていません。** ChatGPT には比較で1回触れるだけで、Claude には触れていません — [AIガジェット通信](https://note.com/ai_gadget621/n/nb7fc3e217ea7)
- note大学の記事：2026/11/30公開、¥100。Threads・物販アフィリエイトの自動化がテーマで、冒頭で Claude と ChatGPT に触れています — [note大学](https://note.com/quirky_frog4014/n/n2b320a03bbce)
- タグページの「こちらもおすすめ」欄に Amazon の書籍『Museの使い方』（¥2,420）と『マンガで学ぶ Meta Muse 超入門』（¥1,888）が出ていました。すでに書籍化も進んでいます — [#Muse](https://note.com/hashtag/Muse)、[#MetaMuse](https://note.com/hashtag/MetaMuse)

### Inferences
- note 上の Meta Muse 記事は少なくとも100本を超えています（#Muse活用 だけで208件と表示）。ただし大半は無料の体験記・入門記事です。
- スキ数はタグ一覧に表示されず、今回の方法では記事ごとの人気は比べられませんでした。代わりの指標になるのは「〇部突破」と書かれたタイトルで、Threads 系の有料記事が売上を示しています（K-style 50部超 ¥4,580、hana 75部超 ¥2,480）。

### Gaps
- API が403で、記事ごとのスキ数・正確な公開日・購入数を一括で取れませんでした。検索ページも動的読み込みのため取得できませんでした。
- WebSearch 由来の記事（#17〜25、#31〜39、#48〜61、#63〜65、#70〜78、#80〜81）は記事ページを開いていないため、価格・公開日は「未確認」です。

## 2. 何がよく書かれているか（テーマ・価格の分布）

### Takeaway
多いテーマは順に、(1) 入門・使い方・料金、(2) 他のAI（ChatGPT / Claude / dots / Claude Duet）との比較、(3)「スペース」でのミニアプリ作成、(4) 安全性・個人情報、(5) Threads / Instagram の運用とアフィリエイト、(6) 生活の自動化（買い物・ポイ活・旅行・家事）です。有料記事は ¥100〜¥4,980 で、中央値は ¥500 です。高額帯（¥1,980〜¥4,980）は Threads のフォロワー増・プロンプト集と、Claude Code 併用（梶谷氏）に集中しています。

### Cited Findings
- テーマ別の内訳（上の82本、重複あり・タイトルからの手作業分類）：入門・使い方・料金・アップデートが約22本（#48〜64、#67〜69 など）。他AIとの比較・併用が約17本（#1、#11、#31〜47、#80）。副業・収益・アフィリエイトが約22本（「副業」列がY）。スペースのアプリ作成が約6本（#25、#74〜76 ほか）。安全性が約5本（#15、#53、#70〜73）。Muse Spark / Video のモデル評価が約5本（#77〜80 ほか）— 出典は上表の各URL
- 価格を確認できた有料記事15本：¥100×2、¥200、¥220、¥300、¥500×3、¥980、¥1,280、¥1,480、¥1,980、¥2,480、¥4,580、¥4,980。中央値 ¥500、平均 約 ¥1,320 — [#Muse](https://note.com/hashtag/Muse)、[#MetaMuse](https://note.com/hashtag/MetaMuse)、[#Muse活用](https://note.com/hashtag/Muse活用)、[note大学](https://note.com/quirky_frog4014/n/n2b320a03bbce)
- **¥980 ちょうどの Muse 記事は1本**：nao「Threadsのアフィリエイト…Museで商品探しから投稿まで自動化する仕組み」 — [nao](https://note.com/mgane/n/n0e66af6fa068)
- #Muse活用 タグの50件のうち有料は4件だけ（¥4,580、¥300、¥980、¥200） — [#Muse活用](https://note.com/hashtag/Muse活用)
- 比較記事の大筋は一致しています。「成果物は Claude、手軽な用事や身の回りの代行は Muse」 — [りょうた](https://note.com/ramblingdays/n/nb0e1981a5bf1)、[はやみみ](https://note.com/hayamimi0123/n/n472cebbc52d4)
- 料金の記述：無料枠は週ごとの上限つき、有料は $20 / $100 の2プラン — [高橋くん](https://note.com/chankostin/n/n9388a2372e37)。Power・Maximum の金額は公式ページに表示がなかったという注記つきの記事もあります — 出典はWebSearchの要約（[小峯知之](https://note.com/csfive/n/n51e8fd43d9c5) ほか）。公式情報での確認が必要です。

### Inferences
- 「入門・使い方」「ChatGPT / Claude との違い」「安全設定」「スペースで〇〇アプリを作ってみた」は、本数が多く無料記事も豊富なため飽和しています。有料で売るのは難しいとみられます。
- 「Threads / Instagram 運用 × Muse」は有料記事が最も売れている（部数を表示している）領域ですが、競合も ¥980〜¥4,580 と多く、ここも混み合っています。
- ¥980 という価格帯は Muse 関連ではほぼ空いています（確認できたのは1本）。

### Gaps
- 価格を確認できたのは15本だけで、WebSearch 由来の記事の価格は未確認です。上の分布は傾向として扱う必要があります。

## 3. 足りていないもの（ギャップ）

### Takeaway
「Muse と Claude を組み合わせ、実際に試した副業ワークフロー（成果物の実物つき）」を書いた記事は、高額な梶谷氏の記事（¥4,980、主に本業・開発用途）を除くとほとんど見当たりませんでした。副業系の記事は「自動化できる」という構想を書くものが中心で、実際の数値や失敗・制約を正直に書く記事は少数です。

### Cited Findings
- 副業を前面に出した「完全保存版」記事でも、実際の収益や運用結果は書かれていません — [AIガジェット通信](https://note.com/ai_gadget621/n/nb7fc3e217ea7)
- 稼げた事例を分析した記事は、成功例の多くが直接の売上ではなく、節約・手数料の回収・時間の短縮だったとまとめています。また、Meta の幹部が「Muse に1万ドル稼いでと頼むだけではうまくいかない」という趣旨の発言をしたと紹介しています — [資産アップ研究家](https://note.com/natty_quoll9640/n/nd16fb30094aa)（WebSearch の要約による。本文は未確認）
- SNS で出回る「ポイ活の自動化で稼げる」話を実際に試して疑問を呈した記事もあります — [つむぎ](https://note.com/chiisana_sns/n/n435d197471a6)
- スペース機能を「稼ぐ機能」ではなく、日々の事務を減らすものと位置づける記事 — [ChatGPTの魔術師](https://note.com/strawberry1982/n/n177d23b70eb4)（WebSearch の要約による）
- 日本では、メルカリや Money Forward ME などとの連携が2026年11月時点でまだ確認できておらず、note・ココナラ・BASE との公式連携も発表されていないとの指摘 — WebSearch の要約による（出典記事は特定できず。上の副業系記事のいずれか）
- Claude との組み合わせを扱う記事は大半が「比較」や「使い分け」で、具体的な受け渡し手順を書いたものは少数です。例外は、梶谷氏の連動構成（¥4,980）と、緑どんぐり氏の「Muse・Codex・Claude Codeで伝え忘れを見つける」（無料）です — [梶谷健人](https://note.com/kajiken0630/n/n10403755e8a7)、[緑どんぐり](https://note.com/green_donguri/n/n986a506fa940)
- プロンプト集はすでに複数あります（28本・77選・50選・リール150本・10選）。ただし SNS 運用向けか汎用のものが中心です — [あるての部屋](https://note.com/art_photograph/n/nf2fc705debb0)、[はる](https://note.com/haru_000/n/nf1f2fddc4695)、[hinata](https://note.com/studio_hinata/n/n73664f438cbd)、[みお](https://note.com/mioponchannel_/n/nf92bf7c60756)
- 実際に試した記録として、副業を Muse に任せる実験日記（Day1）や「自動収益化の検証記録」のような連載はあります。ただし始まったばかりで、まとまった数字はまだ出ていません — [ちゃん](https://note.com/curry_skiski_bot/n/n9c32f36eaeb0)、[ハッピー](https://note.com/happy20261105/n/nafae290948e8)

### Inferences
- 空いている領域（オリジナリティを出せる余地）：
  1. **Muse（調べる・監視する・下書き・スペース）→ Claude（仕上げ・長文・成果物）の受け渡しを、実際に回した副業ワークフロー**。¥980 帯の個人向けで、Claude Code を前提にしない形。
  2. **成果物の実物**（作った納品物・スペースの画面・Claude で仕上げた文章の前後比較）を画像で見せる記事。
  3. **正直な制約の一覧**：日本未対応の連携、学習設定がデフォルトでオン、送信・購入には確認が入る、無料枠の週ごとの上限、「稼げる」主張の多くが節約・時短である点。
  4. **コピペで使える Muse 用と Claude 用のプロンプトの「ペア」**（既存のプロンプト集は Muse 単体か SNS 向け）。
- 避けたほうがよい領域：入門・料金の解説、ChatGPT との違い、安全設定のまとめ、Threads のフォロワー増。いずれも数十本の無料・有料記事がすでにあります。

### Gaps
- 有料記事の本文（ペイウォールより先）は確認していません。そのため、既存の有料記事が「Muse × Claude の副業ワークフロー」を実際に含んでいるかどうかは、梶谷氏の記事の目次以外は不明です。
- スキ数が取れなかったため、どのテーマが「読まれている」かは部数を表示しているタイトルからの推測にとどまります。
