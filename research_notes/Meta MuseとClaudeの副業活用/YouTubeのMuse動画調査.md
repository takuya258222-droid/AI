# YouTubeのMuse動画調査（Meta Muse × 副業 / SNS / SEO / Claude連携）

調査日: 2026-12-19
方法: WebSearch（youtube.com絞り込み含む）で動画を収集し、全動画を YouTube 公式 oEmbed（`youtube.com/oembed`）で照会して「実在・タイトル・チャンネル名」を確認済み。
制約（重要）: YouTube本体ページは取得がブロックされ（Googleの bot 確認画面へ302）、**再生回数・投稿日・コメント欄・字幕は直接取得できなかった**。動画の中身についての記述は、検索エンジンが返した説明文の抜粋（スニペット）に基づくもので、動画を実際に視聴して確認したものではない。各記述は「説明文/スニペットによると」の扱い。

---

## 1. どのチャンネル・動画がMuseを扱っているか（一覧）

### Takeaway
oEmbedで実在を確認したMuse関連動画は **68本**（日本語29本、英語35本、中国語3本、ポルトガル語1本）。日本語は「始め方・設定・料金」の解説が大半で、「副業」系は数本、「Muse×Claude」連携・比較は6本。アフィリエイト（ブログ/SEO）にMuseを使う日本語動画は見つからなかった。

### Cited Findings

#### A. 日本語：入門・使い方・設定（13本）
| # | タイトル | チャンネル | URL |
|---|---|---|---|
| 1 | Muse完全解説【これ1本で全てわかる】無料で十分使えるMeta AI活用 | KEITO【AI&WEB ch】 | https://www.youtube.com/watch?v=-vlfdARcxqs |
| 2 | Metaの無料パーソナルAIエージェント「Muse」の特徴・使い方・活用事例！～Gmail・カレンダー連携から動画・画像生成まで丸投げできる～ | AI大学【AI&ChatGPT最新情報】 | https://www.youtube.com/watch?v=9FLNYHMFeGc |
| 3 | AIに生活の用事を任せたらどうなる？MetaのMuseを5日間使ってみた | ワタナベカズマサ | https://www.youtube.com/watch?v=vLY9pMa_kV8 |
| 4 | 【マジ神】MetaのAI秘書「Muse」教科書｜最強活用法~重要な設定まで徹底解説 | SHIFT AI ニュース | https://www.youtube.com/watch?v=u9PqpLEWgro |
| 5 | Meta Museの使い方10選、始め方・初期設定・招待コードまで16分で解説 | AI速報ラジオ | https://www.youtube.com/watch?v=gLZfoXTPy_w |
| 6 | 【５分でわかるMeta Muse ガイド】Meta Muse（ミューズ）とは？使い方・料金・できることを5分で解説【日本上陸】 | タオ・デザイン・ラボ | https://www.youtube.com/watch?v=SoLobWpUuY4 |
| 7 | MetaのAI秘書Museが日本上陸｜できること・料金・使い方【2026年10月】 | AIツールの達人 | https://www.youtube.com/watch?v=2B4jptxYRl4 |
| 8 | 【公式】Muse でChrome を動かせ！公式の拡張機能「Muse from Meta」でできること・入れ方・気をつける点 | SHISHIGAMI TECH CH | https://www.youtube.com/watch?v=YGEDE10M0LA |
| 9 | メタのAIエージェント「Muse」はどこまで使える？ 無料で始める手順と「ここは注意」の設定 | コアラ社長のAI仕事術 | https://www.youtube.com/watch?v=0dTM6NcCTmo |
| 10 | 始め方を知らないと置いていかれる？MetaのAI「Muse」とは | とりあえずAIに動かされてみた | https://www.youtube.com/watch?v=J1_OP5-bdyQ |
| 11 | 【完全攻略】Metaの新AI「Muse」の始め方・使い方8選・使う前の設定まで1本で｜無料・ひとりビジネスで使える | なつごん【AIの使い方】 | https://www.youtube.com/watch?v=M_FOk6yqykk |
| 12 | 【新登場】Metaの秘書AI「Muse」がついに日本上陸！無料でここまで使える便利機能と仕事術を徹底解説 | 社長のAI実践チャンネル -眼から鱗 長島- | https://www.youtube.com/watch?v=AsoyHmLzQlQ |
| 13 | Metaの新AI「Muse」を使ってみた！ | えれな 世界で働くオンライン秘書 | https://www.youtube.com/watch?v=bcTK6IFv5zU |

#### B. 日本語：副業・稼ぐ・SNS運用・スキル（10本）
| # | タイトル | チャンネル | URL |
|---|---|---|---|
| 14 | 【スマホでOK】最新AI「Muse」を使った作業で月8万！ココナラで受注！寝る前に頼めば朝には仕事が進む！？収益化方法を初心者向けに完全解説【おすすめ 副業】 | 鈴木さん-中高年からのAI副業- | https://www.youtube.com/watch?v=oPco_540cmQ |
| 15 | 【無料で稼げる】最新AIの「Museで稼げる」は本当なのか？【在宅ワーク】 | AI副業の真実 (データ分析) - みら | https://www.youtube.com/watch?v=ScW7i5CYBCk |
| 16 | 「AIで寝てる間に稼げる」は本当？MUSEを使った怪しい儲け話を一次情報で検証｜ごましおリサーチ #1 | ごましお放送局 | https://www.youtube.com/watch?v=88EzOuSi9wg |
| 17 | 【MetaのMuse完全解説】危険性と安全な活用を知れば最強になるAI！MetaのAI Museはなぜ無料で配られているのか | ナオさんTV ういんどなお | https://www.youtube.com/watch?v=SUkaLTQ8Bvs |
| 18 | 「Muse」はなぜ無料？ Metaの本当の狙いとは？ | ずんだもんとAIの魔法 | https://www.youtube.com/watch?v=dpBEK7CfC8o |
| 19 | 【最新版】Museに入れるべき神スキル7選｜リンクを送るだけでショート動画・Threads副業が激変【Meta AI】 | 勇者アルファ【アフィリエイト攻略】 | https://www.youtube.com/watch?v=-GjPzy6ZR3g |
| 20 | 【保存版】Muse に入れたいスキル18選｜調査ツール『grove』・日本語の整形『nihongo』・スレッド管理『relay』！ | SHISHIGAMI TECH CH | https://www.youtube.com/watch?v=7lctqhDwc8c |
| 21 | MUSEの便利すぎる神機能7選。（Shorts） | ひろゆき【SNS×AI攻略】 | https://www.youtube.com/shorts/a5yLevof8SM |
| 22 | Meta Muse 使い方｜Threads の分析・ネタ出し・投稿を一言ずつ頼んだ全記録 | てつろー【マネするだけAI時短術】 | https://www.youtube.com/watch?v=blh73pn7CyY |
| 23 | MuseにThreadsの返信を手伝ってもらったけど | アシカガCH | https://www.youtube.com/watch?v=okOkElSDQIk |

#### C. 日本語：Muse × Claude / 他AI 比較・連携（6本）
| # | タイトル | チャンネル | URL |
|---|---|---|---|
| 24 | 【MUSE特集１】MuseとClaude Codeで、24時間働くAIチームを作った | ギリギリ開発会議 by ボイスアップラボ | https://www.youtube.com/watch?v=DbEKPA_XHw4 |
| 25 | 【これはやって！】パーソナルAI「Muse」×「Claude Cowork」連携！先回りする一流の秘書に育つフォルダ設計術 | 社長のAI実践チャンネル -眼から鱗 長島- | https://www.youtube.com/watch?v=ervsY6M6xSs |
| 26 | Claude Code と Muse、メモを合わせると何が楽になる？｜同期させるのは MD ファイルだけ、正本の決め方、共有フォルダに置くもの | SHISHIGAMI TECH CH | https://www.youtube.com/watch?v=uxzkX1R_3ic |
| 27 | Muse と Claude in Chrome、何が同じで何が違う？ 公式の説明と画面で比べた | AI資料室 | https://www.youtube.com/watch?v=THsG1ttXXEM |
| 28 | 【Meta Museとは？】AIに財布を渡す日が来た ── Muse vs Gemini Spark vs Claude Cowork、違いは「誰が許可するか」 | スラのAI実験室 | https://www.youtube.com/watch?v=zer0fnscsSI |
| 29 | Claude Duetが来た。Dots・Museも使う私が、AIを一つに絞らない理由 | TAKU Lifescape | https://www.youtube.com/watch?v=epAdaY2NRyI |

#### D. 英語：解説・ニュース・チュートリアル（11本）
| # | タイトル | チャンネル | URL |
|---|---|---|---|
| 30 | What The Hell Is Meta Muse? Meta's New AI Agent Explained | tabGeeks | https://www.youtube.com/watch?v=R-7kbHNPYwc |
| 31 | Meta's Muse: Cute AI Agent Or 'AI Trojan Horse'? | BBC News | https://www.youtube.com/watch?v=9VTuKGI54vQ |
| 32 | Meta's Muse can run your digital life. Here's how it works | Reuters | https://www.youtube.com/watch?v=hwKzVU4pLlY |
| 33 | Meta Muse Tutorial: How to Use Meta's New AI Agent (Step by Step) | Skilss AI | https://www.youtube.com/watch?v=Gn02FgJlIIE |
| 34 | What Is Muse? Meta's Personal AI Agent, Explained | Cog Muse | https://www.youtube.com/watch?v=k_BqpGn2BTg |
| 35 | Meta's Muse Explained in 2 Minutes | 2 Minute Concept | https://www.youtube.com/watch?v=K5QbNBGYYvA |
| 36 | Meet Muse: Meta's AI Agent and Its Weird Little Mascot | Zone MK | https://www.youtube.com/watch?v=_boVq_Slml4 |
| 37 | Meta Muse Tutorial for Beginners (Set Up + 3 Real Uses) | ZoCo Marketing | https://www.youtube.com/watch?v=qb2Quotxexk |
| 38 | Meta Muse AI Tutorial: Safe Setup + 5 Agent Workflows | Rick Janson Coaching | https://www.youtube.com/watch?v=MRVa4ZMRwkk |
| 39 | Meta's Muse AI, one week in — real user reactions, and why integrations beat model quality | Remco Livain | https://www.youtube.com/watch?v=mihgXsVjrCM |
| 40 | How to Turn Off Muse on Instagram (Unlink Meta's New AI Agent)（Shorts） | AI With Taste | https://www.youtube.com/shorts/Mc-Y2HaOGQE |

#### E. 英語：SNS/マーケ/SEO活用（9本）
| # | タイトル | チャンネル | URL |
|---|---|---|---|
| 41 | How I Used Meta Muse With Instagram Saves to Generate 100K+ Views | Joon Ahn | https://www.youtube.com/watch?v=QweKTjwMgC8 |
| 42 | Meta's First AI Agent Is Here. Muse Is Free and Not What You Think | Nicky Saunders | https://www.youtube.com/watch?v=gXEsJZy9Nbo |
| 43 | WTF is Meta's Muse And How Can It Help My Content | Nicky Saunders | https://www.youtube.com/watch?v=v-Ax6uQaM0U |
| 44 | 7 Insane Use Cases For Muse AI (No Code Needed) | ZoCo Marketing | https://www.youtube.com/watch?v=zOJJpKynnJM |
| 45 | Top 3 Meta Muse AI Agent Use Cases For Small Businesses | Stephanie Nyarko | https://www.youtube.com/watch?v=-zTQ4nfY0-k |
| 46 | How to Use Meta Muse AI to Automate Facebook & Instagram Posts（Shorts） | BizCrown Media | https://www.youtube.com/shorts/aCTQraCVNgI |
| 47 | I Turned Meta's Muse AI Into a 24/7 SEO Agent | Ryan Katsnel | https://www.youtube.com/watch?v=GfdTKuyzzQQ |
| 48 | Muse for Marketing: Let Meta's AI Agent Run Your Google Ads, Meta Ads and SEO Through Ryze (2026) | Alex Moreau | AI for Ads & SEO-GEO | https://www.youtube.com/watch?v=JbueR00gWCI |
| 49 | I Gave Meta's Muse The Most Boring Job I Had. It Found $5,350 A Year. | AI News & Strategy Daily / Nate B Jones | https://www.youtube.com/watch?v=gbbPBr3OraQ |

#### F. 英語：お金を稼ぐ系（9本）
| # | タイトル | チャンネル | URL |
|---|---|---|---|
| 50 | 5 Proven Ways to Make Money with Meta Muse | Christian Peverelli | https://www.youtube.com/watch?v=QIxTHXjGGfo |
| 51 | Meta Muse Will Create 1,000 Millionaires | Greg Isenberg | https://www.youtube.com/watch?v=tpZOU1ugODQ |
| 52 | How to Make Money With Meta Muse & ChatGPT Dots | TechPop Guy | https://www.youtube.com/watch?v=ZY28O-4Oa_U |
| 53 | 5 Insane Ways to Make Money with Meta Muse - Full Walk Through | Percy Kintu / AI Made Simple | https://www.youtube.com/watch?v=zD_UxnfVV14 |
| 54 | 4 Ways To Make Money With Muse AI From Meta (For Beginners) | Income Testing Lab | https://www.youtube.com/watch?v=piJuikb_fQU |
| 55 | I Tried Making Money With Muse AI from Meta (Honest Review) | Income Testing Lab | https://www.youtube.com/watch?v=yXF7ncq_9Hg |
| 56 | Can You Make Money With Muse AI From Meta? (Honest Review) | Income Testing Lab | https://www.youtube.com/watch?v=yiu-qz0yb3M |
| 57 | Muse + Pinterest = Your First $1000 On Autopilot (Full Tutorial) | Ron'dre Silk | https://www.youtube.com/watch?v=3sdInHT5ZAY |
| 58 | How to Make $500/Month With Meta Muse AI (Step-by-Step) | How to Make Money From AI | https://www.youtube.com/watch?v=QbR14Vn8nw4 |

#### G. 英語：Muse vs Claude / ChatGPT 比較（6本）
| # | タイトル | チャンネル | URL |
|---|---|---|---|
| 59 | Muse vs ChatGPT vs Claude: I Gave Them the Same 3 Real Jobs | Nick Tests AI | https://www.youtube.com/watch?v=CUs2wDg65xY |
| 60 | Is Meta's Muse Wonder Better Than Claude? (Explained) | Hyperautomation Labs | https://www.youtube.com/watch?v=khwd2SDgRME |
| 61 | ChatGPT Dots vs Claude Duet vs Meta Muse: Which AI Agent Is Worth It? | GistOnly AI | https://www.youtube.com/watch?v=l1P4SOsAxWI |
| 62 | this free AI is better than claude | Full Value Dan | https://www.youtube.com/watch?v=vH8QAUY8GDo |
| 63 | I Tested Claude Duet vs Meta Muse vs ChatGPT Dots LIVE (Who Wins?) | Nicky Saunders | https://www.youtube.com/watch?v=f2Uk4MNDvpk |
| 64 | Muse vs ChatGPT Dots vs Claude Duet: Free-Start AI Agent Comparison | ClaudeCraft AI | https://www.youtube.com/watch?v=C7AGDYtzT4Y |

#### H. その他言語（4本）
| # | タイトル | チャンネル | URL |
|---|---|---|---|
| 65 | 美國人瘋了！讓Muse全自動幫你賺錢 一天200美金、拿真錢下注…10支賺錢片全看完 最後誰真的賺到錢？ | 特斯拉王國TESLA Kingdom（台湾） | https://www.youtube.com/watch?v=QsCTRVV5La4 |
| 66 | 全美瘋傳！網紅喊Muse將造出1000個百萬富翁 美國10支賺錢大法全看完…錢最後流去了哪？ | 特斯拉王國TESLA Kingdom（台湾） | https://www.youtube.com/watch?v=bBjJirgUbAQ |
| 67 | 祖克柏：Meta 的 Muse AI 代理，會幫大家賺錢 | ADAM LIL | https://www.youtube.com/watch?v=9gc-jDABByk |
| 68 | MUSE AI CHEGOU NO BRASIL: A IA QUE TRABALHA 24H PRA VOCÊ DE GRAÇA (TESTEI POR 24 HORAS) | Hora de Negócios（ブラジル） | https://www.youtube.com/watch?v=KRIik7CjDpY |

（備考: 検索に出た「Meta Muse AI Is Finally Here (And It's Scary Good)」 https://www.youtube.com/watch?v=U1OFWwCiPfM はoEmbedで見つからず＝削除/非公開の可能性。一覧からは除外。）

### Inferences
- 日本語の動画は「日本上陸（10/23）」直後の入門・設定解説に偏っており、**具体的な副業ワークフローを手順付きで示す日本語動画は少ない**（#14、#19、#22が主な例）。
- 英語圏は「稼ぐ」系が多く、台湾のニュース番組（#65/#66）がそれらを「10本全部見て検証」する企画まで出ている＝稼げる系の主張が過熱している。
- Muse×Claudeは日本語のほうが濃い（Claude Code・Claude Cowork・Claude in Chrome との連携/比較が5本以上）。ただし開発者・経営者向けで、「副業初心者向け」の切り口ではない。

### Gaps
- 再生回数・投稿日・高評価数は取得できず（YouTube側のbot判定でページ取得不可）。人気順の並べ替えはできていない。
- 検索エンジン経由のため網羅ではない。Instagram / Threads 上のショート動画（リール）は今回の対象外。

---

## 2. 実際に見せている使い方・ワークフロー・プロンプト

### Takeaway
動画（説明文ベース）で示されている使い方は、①Threads/Instagramの分析→ネタ出し→下書き→予約投稿、②スキル（リンクを送って入れる手順書）でショート動画やThreads投稿の質を上げる、③ココナラで調べ物・写真加工を受注、④サブスク解約・節約、⑤SEO/広告の運用代行、⑥Claude Codeを「Museのマシン」に入れて記事執筆〜デプロイまで任せる、の6系統。**具体的なプロンプト文をそのまま載せている説明文は見つからなかった。**

### Cited Findings
- Threads運用：会社員が自分のThreadsでMuseを試し、「30日分の分析が1分で返り、そのままネタ出し→下書き→投稿→数字のチェックの予約まで」一言ずつ頼んで進めた記録 — [てつろー #22](https://www.youtube.com/watch?v=blh73pn7CyY)
- Instagram自動化：古い投稿の再利用、キャプションの書き換え、予約投稿 — [BizCrown Media #46](https://www.youtube.com/shorts/aCTQraCVNgI)
- ブラジルの検証：朝に動画5本を用意し、日中の指定時刻に自動投稿させる運用を24時間試した — [Hora de Negócios #68](https://www.youtube.com/watch?v=KRIik7CjDpY)
- 「Museはコンテンツを作るものではなく、Instagram・受信箱・カレンダーを読む」という位置づけの紹介 — [Nicky Saunders #42](https://www.youtube.com/watch?v=gXEsJZy9Nbo)
- Instagramの「保存」データとMuseを使って10万再生超を出した、という主張 — [Joon Ahn #41](https://www.youtube.com/watch?v=QweKTjwMgC8)（タイトルのみ確認、手順詳細は未確認）
- InstagramのDM内でのMuse展開は2026-11-24に始まった、アカウントセンター経由で連携解除できる — [AI With Taste #40](https://www.youtube.com/shorts/Mc-Y2HaOGQE)（**米国の話か日本含むか未確認**）
- スキル：Museにリンクを送るだけで入れられるスキル7つ（全部無料）で、ショート動画やThreads投稿の質が変わる — [勇者アルファ #19](https://www.youtube.com/watch?v=-GjPzy6ZR3g)
- スキル18選（調査ツール grove、日本語整形 nihongo、スレッド管理 relay 等）。人が作ったスキルを入れる前にMuseに中身を確認させる方法にも触れる — [SHISHIGAMI TECH CH #20](https://www.youtube.com/watch?v=7lctqhDwc8c)
- ココナラで「調べ物」と「商品写真の加工」を受注する方法。寝る前に頼めば朝には仕事が進む — [鈴木さん #14](https://www.youtube.com/watch?v=oPco_540cmQ)
- 忘れていたサブスクの洗い出しで年$5,350を発見、うち年約$1,285分を解約済み — [Nate B Jones #49](https://www.youtube.com/watch?v=gbbPBr3OraQ)
- SEOエージェント化（キーワード調査など） — [Ryan Katsnel #47](https://www.youtube.com/watch?v=GfdTKuyzzQQ)；Ryze AI経由でGoogle Ads / Meta Ads / GA4 / Search Console / Shopify に接続 — [Alex Moreau #48](https://www.youtube.com/watch?v=JbueR00gWCI)（**外部サービス連携は日本では「準備中」とする記事あり。後述**）
- Pinterestでのアフィリエイトを手順で解説 — [Ron'dre Silk #57](https://www.youtube.com/watch?v=3sdInHT5ZAY)（英語系で唯一のアフィリエイト直撃動画。中身は未確認）
- 地元店舗向けのリード獲得代行、サイトが無い新規開店店舗への営業（Web制作）、マーケ代行 — 「稼ぐ」系英語動画の説明文 [#50](https://www.youtube.com/watch?v=QIxTHXjGGfo) / [#53](https://www.youtube.com/watch?v=zD_UxnfVV14) 等（どの動画の記述か個別には未特定）
- Muse×Claude Code：「Museのマシン」にClaude Codeを入れて記事の執筆からデプロイまで任せた。16日間使い倒した記録（全3回の1本目） — [ギリギリ開発会議 #24](https://www.youtube.com/watch?v=DbEKPA_XHw4)
- Claude CodeとMuseのメモ共有：同期するのはMDファイルだけ、どちらを正本にするか決める、共有フォルダに置くもの — [SHISHIGAMI TECH CH #26](https://www.youtube.com/watch?v=uxzkX1R_3ic)
- Muse×Claude Coworkの連携と「フォルダ設計術」 — [長島 #25](https://www.youtube.com/watch?v=ervsY6M6xSs)
- 公式Chrome拡張「Muse from Meta」でログイン済みブラウザを操作させる — [SHISHIGAMI TECH CH #8](https://www.youtube.com/watch?v=YGEDE10M0LA)
- 推奨される安全な使い分け：「頼むのは読む・集める・下書きまで。送る・払う・ログインは人が見る前提」 — 日本語入門動画の説明文（検索スニペット、[#9 コアラ社長](https://www.youtube.com/watch?v=0dTM6NcCTmo) 付近の結果。どの動画か個別には未特定）

### Inferences
- 説明文から見える限り、「調べる（Muse）→書く・整える（Claude）→人が確認して投稿」という分担を**副業目線で手順化した動画は無い**。Claude連携動画はエンジニア/経営者の業務効率向け。
- Muse自体は「作るより読む・集める・予約する」が得意という評価が複数あり、文章の質はClaude側で担保する、という組み合わせの理屈は立つ（推論）。

### Gaps
- 動画内で実際に打ち込んでいるプロンプト本文は取得できず（字幕・画面を見られない）。
- Threads/Instagramの「予約投稿」が日本アカウントで実際に動くかは、動画説明だけでは判断できない。

---

## 3. 失敗・制限・承認・料金・ルール

### Takeaway
報告されている失敗は「アカウントロック」「領収書処理の失敗」「承認拒否なのに完了扱い」など。日本では**外部サービス連携・音声・専用メールが未提供**とする記事が複数あり、英語動画の連携系ワークフロー（Gmail/Notion/Ads/Shopify等）はそのまま日本で再現できない可能性が高い。

### Cited Findings
- Threadsの返信をMuseに手伝わせた後、Threadsアカウントが一時ロックされた（Museが原因かは不明と本人が明記） — [アシカガCH #23](https://www.youtube.com/watch?v=okOkElSDQIk)
- Muse×Claude Code の企画で「領収書で失敗した話」も紹介 — [ギリギリ開発会議 #24](https://www.youtube.com/watch?v=DbEKPA_XHw4)
- note記事の失敗報告：コマンドが終了コード0で終わっても承認が拒否されていて作業は完了していなかった、カレンダーの日付ミス等 — [まさにぃ AI（note）](https://note.com/ai_claudecode/n/n895c07a5e29f)（動画ではなくnote。参考）
- 複数動画が最初に見直す設定として「AIの学習への利用」と「連携サービスへの許可」の2つを挙げる — 日本語入門動画群の検索スニペット（[#9](https://www.youtube.com/watch?v=0dTM6NcCTmo)、[#4](https://www.youtube.com/watch?v=u9PqpLEWgro) 等。個別特定は未確認）
- 安全面：コンテキスト/メモの確認・修正・削除、ガード役エージェントやStripe決済承認などの多層防御を説明 — [tabGeeks #30](https://www.youtube.com/watch?v=R-7kbHNPYwc) 付近の検索スニペット。BBCは「AIのトロイの木馬」論点を提示 — [BBC #31](https://www.youtube.com/watch?v=9VTuKGI54vQ)
- 仕組み：Museとは別のエージェント「Sentinel」がシステムレベルで分離され、許可・ブロック・ユーザー承認へ回すかを判断 — [TechRadar](https://techradar.com/ai-platforms-assistants/i-tried-metas-new-muse-ai-agent-its-incredibly-useful-but-handing-it-my-digital-life-felt-deeply-uncomfortable) / [eesel.ai](https://www.eesel.ai/blog/meta-muse-agent-review)
- 料金：公式ヘルプはドル建てで Power 月$20 / Maximum 月$100、無料は週上限あり（量は非公開）。日本Web版の表示は 無料 / Power 2,799円 / Maximum 13,990円 とする記事あり — [NoLang](https://no-lang.com/learn/meta-muse-pricing) / [Uravation](https://uravation.com/media/meta-muse-personal-ai-agent-japan-2026/)（円価格は記事間で確認時点が異なる。要画面確認）
- 日本での提供状況：2026-10-23開始、iOS/Android/Web。**サービス連携は準備中、音声・アバター・専用メールは後日、端末Muse Charmは日本で購入不可、Realtime Avatarは英語限定**と報じられる — 上記料金記事群の検索結果（[go-hoikushi](https://go-hoikushi.com/meta-muse-nihon-tsukaikata-ryokin/)、[lifrell-tech](https://lifrell-tech.com/3208/) 等）。ただし日本語入門動画#2は「Gmail・カレンダー連携」を題名に掲げており、**記事と動画で食い違い**あり
- 招待コード：コメント欄や記事に招待コードが多数掲載。紹介した側・された側に「10億Museトークン」付与とする記事あり＝勧誘の動機になる — [ScW7i5CYBCk関連の検索結果](https://www.youtube.com/watch?v=ScW7i5CYBCk) / [odentarou.online](https://odentarou.online/muse-ai-sweepstakes-money-tips/)
- 比較動画によると、Muse は無料枠あり（開始にカード必要）、Muse Code は $5/$15/$50/$200 のプラン — [比較動画群 #59–#64](https://www.youtube.com/watch?v=C7AGDYtzT4Y) の検索スニペット（**どの動画の記述か未特定・未検証**）

### Inferences
- 「Gmail連携できる」とする日本語動画と「日本は連携準備中」とする記事が並存。時期差（段階提供）か、動画が米国情報を流用している可能性。noteでは「日本で今できること/まだできないこと」を日付付きで明示するだけで差別化になる。

### Gaps
- 承認（Sentinel）画面が具体的にどんな操作で出るかの日本語動画での実演内容は未確認。
- Meta/Threads/Instagram の利用規約上、Museで返信・投稿を自動化した際のスパム判定ルールについての一次情報は今回見つけていない。

---

## 4. 収入の主張と、その根拠

### Takeaway
収入額を掲げる動画は多いが、**検証可能な証拠（売上画面・期間・経費）を伴うものは説明文レベルでは見当たらない**。むしろ「稼げるは本当か」を検証する動画（日本2本、台湾2本）と、「実際の売上は示されていない」とするレビュー要約が出ている。

### Cited Findings
- 「月8万！ココナラで受注」— 説明文では61歳の人が調べ物と写真加工の2つで1か月約8万円の手取りとされるが、個人事例で再現性の提示なし — [鈴木さん #14](https://www.youtube.com/watch?v=oPco_540cmQ)【未検証】
- 「Meta Muse will probably create 1000+ millionaires」「most slept on arbitrage」— [Greg Isenberg #51](https://www.youtube.com/watch?v=tpZOU1ugODQ) / [同X投稿](https://x.com/gregisenberg/status/2112252038079816082)【予想・誇張、根拠なし】
- 「Your First $1000 On Autopilot」— [Ron'dre Silk #57](https://www.youtube.com/watch?v=3sdInHT5ZAY)、「$500/Month」— [#58](https://www.youtube.com/watch?v=QbR14Vn8nw4)【タイトルの主張のみ、未検証】
- 台湾の番組は米国の「稼げる」動画10本を検証：「1日200ドル」「週15分で最初の1000ドル」「実際に賭けに使わせた」などの主張を紹介し、「3か月後、お金はどこへ流れたか」を問う — [特斯拉王國 #65](https://www.youtube.com/watch?v=QsCTRVV5La4) / [#66](https://www.youtube.com/watch?v=bBjJirgUbAQ)
- 日本の検証：「Museで稼ぐ」系動画15本からパターンを整理し、「効率化には向いている」理由と、副業初心者が気をつけたい勧誘の流れを解説 — [みら #15](https://www.youtube.com/watch?v=ScW7i5CYBCk)
- 日本の検証：「寝てる間に稼げる」を公式・一次情報で照合 — [ごましお放送局 #16](https://www.youtube.com/watch?v=88EzOuSi9wg)
- Income Testing Lab のレビュー要約：プリントオンデマンド・デジタル商品・小規模事業サービスで評価したが、価格は例示で、実売や顧客獲得コスト、1か月の利益の証拠は示されていない — [joaoqueiros.com要約](https://www.ai.joaoqueiros.com/blog/muse-ai-income-testing-lab-print-on-demand-digital-services)（対象: [#55](https://www.youtube.com/watch?v=yXF7ncq_9Hg) / [#56](https://www.youtube.com/watch?v=yiu-qz0yb3M)）
- 「AIエージェントが払ってくれるのではない、払うのは客だ」という指摘 — 英語の稼ぐ系動画の検索スニペット（動画個別特定は未確認）
- 証拠付きの数字として比較的具体的なのは「節約額」：年$5,350発見・年約$1,285解約済み — [Nate B Jones #49](https://www.youtube.com/watch?v=gbbPBr3OraQ)（収入ではなく支出削減）
- 動画外だが同じ文脈：X上には「Museにnoteを書かせ完全自動で37万円」「Muse×300円noteで月10万ロードマップ」などの投稿があり、懸賞応募を4日で44件・当選0件というnote報告もある — [せいぬ X](https://x.com/seinu_note/status/2130649430764528092)【未検証】/ [たいやき X](https://x.com/tai_nesoberi/status/2129500676455792881)【未検証】/ [検索結果要約](https://note.com/strawberry1982/n/n3005cf9fdf64?hl=en)

### Inferences
- 「稼げる」系への疑いがすでに広がり、検証動画が出始めている段階。980円noteで「月○万」を掲げると埋もれる／信用を落とす。逆に「自分で試した実数（作業時間・件数・失敗）」を出すほうが差別化になる。

### Gaps
- どの動画も、説明文段階では売上の画面や期間・経費が確認できない。動画本編で示している可能性はあるが未視聴のため不明。

---

## 5. 視聴者が知りたいこと・まだ誰もやっていないこと（ギャップ）

### Takeaway
コメント欄は直接取得できなかったが、動画の題名・説明文の分布から、**「日本アカウントで、Muse（調べる・集める）とClaude（書く・整える）を分担させ、アフィリエイト/ブログ/Threadsを回す、失敗込みの実録」**は見当たらない空白。

### Cited Findings（ギャップの根拠）
- 日本語でアフィリエイト/ブログ記事作成にMuseを使う具体例は検索で見つからなかった（Threads運用例のみ） — 検索結果（#22、#23、#19）
- Muse×Claude連携の日本語動画はClaude Code（開発）・Claude Cowork（秘書/フォルダ設計）・Claude in Chrome（比較）向けで、副業の成果物（記事・投稿）を作る流れではない — [#24](https://www.youtube.com/watch?v=DbEKPA_XHw4) / [#25](https://www.youtube.com/watch?v=ervsY6M6xSs) / [#26](https://www.youtube.com/watch?v=uxzkX1R_3ic) / [#27](https://www.youtube.com/watch?v=THsG1ttXXEM)
- 動画外ではnoteに「Museで24時間ネタ収集、Claudeで執筆。X・ブログ発信を半自動化」という記事が既にある — [ラムオ（note）](https://note.com/ramuo99/n/n9c793cb40275)（**この切り口は完全な空白ではない**点に注意）
- 視聴者の懸念として、金銭タスクを自律実行されることへの不安コメントの存在が検索スニペットで示唆 — [tabGeeks #30 周辺](https://www.youtube.com/watch?v=R-7kbHNPYwc)（コメント本文は未確認）
- 「Instagramでの連携を切りたい」需要（オフにする方法の動画がある） — [#40](https://www.youtube.com/shorts/Mc-Y2HaOGQE)

### Inferences（note向けの未開拓アングル候補）
1. **「日本で今日できること限定」版**：連携準備中・音声なし等の制限を前提に、米国動画のワークフローを日本向けに置き換える（例: Gmail連携の代わりに手動アップロード→Muse要約→Claude清書）。動画と記事で食い違いがあるため、日付付きで実機確認した一覧は価値が高い。
2. **Muse=リサーチ係、Claude=編集長の分担表**：アフィリエイト案件調査・競合Threads分析をMuse、記事/投稿の文章・ステマ規制（PR表記）チェックをClaudeに任せる具体プロンプト集。日本語動画では未出。
3. **失敗の実録とアカウント保護**：Threadsロック報告（#23）や「承認拒否なのに完了扱い」報告を踏まえ、「送る・投稿する・払うは人が押す」ルールと、承認画面の見方を手順化。
4. **稼げる系の検証の延長**：検証動画（#15/#16/#65/#66）は「誇張を暴く」で止まっている。「では現実的に何円・何時間で何ができたか」という小さな実数を出すnoteは空白。
5. **招待コード商法から距離を置く姿勢**：招待コードでトークンが増える仕組みが勧誘を生んでいるため、「招待コードを貼らない」こと自体が信頼の差別化になる。
6. **スキル（手順書）を自作して副業用に配る**：スキル紹介動画は「他人のスキルを入れる」中心。Claudeでスキル（MD手順書）を書いてMuseに入れる流れ（#26の「MDファイル同期」の応用）を副業向けに示すものは未見。

### Gaps
- コメント欄の具体的な質問（例:「日本で連携できない」「無料枠がすぐ尽きる」等）は取得できず、上記は題名・説明文からの推測。
- 再生回数が取れないため、どの切り口の需要が大きいかを数値で比較できていない。動画ページを人が開いて再生回数・日付・コメント上位を確認する追加作業を推奨。
