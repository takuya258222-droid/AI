# note.com 自動投稿ツール・ライブラリおよび利用規約の調査

## GitHub上のnote.com自動化リポジトリ

### Takeaway
note.com向けの自動化ツールはGitHub上に複数存在するが、いずれも非公式であり、Playwrightによるブラウザ自動化または非公式API利用に依存している。MCP（Model Context Protocol）サーバーとして実装されたものが2025〜2026年に複数登場している。

### Cited Findings

**Go-555/note-post-mcp** (TypeScript/Node.js)
- スター数: 57、コミット数: 23 — [GitHub](https://github.com/Go-555/note-post-mcp)
- Playwrightによるブラウザ自動化でnote.comに記事を投稿するMCPサーバー。`publish_note`（公開）と`save_draft`（下書き保存）の2つのツールを提供 — [README](https://glama.ai/mcp/servers/@Go-555/note-post-mcp/blob/8d19194c4253d92266af88f0ec9ea217bd9f8bed/README.md)
- Markdownファイル（タイトル・本文・タグ）を読み取り、Playwrightで記事を作成。サムネイル画像のオプションあり — [README](https://glama.ai/mcp/servers/@Go-555/note-post-mcp/blob/8d19194c4253d92266af88f0ec9ea217bd9f8bed/README.md)
- 初回ログイン時に`npm run login`で認証状態ファイルを保存し、以降はそのファイルを使用 — [GitHub](https://github.com/Go-555/note-post-mcp)
- v2版も存在: note-post-mcp-v2 — [ClaudeMarket](https://claudemarket.ai/mcp/Go-555/note-post-mcp-v2)

**drillan/note-mcp** (Python 3.13+)
- スター数: 5、コミット数: 334（mainブランチ） — [GitHub](https://github.com/drillan/note-mcp)
- note.comの非公式APIを使用するMCPサーバー。記事の作成・編集・公開・削除、画像アップロード、MarkdownからHTMLへの変換をサポート — [GitHub](https://github.com/drillan/note-mcp)
- 利用規約リスクに関する詳細な分析をDISCLAIMER.mdに追加（Issue #196、2026年1月にクローズ） — [Issue #196](https://github.com/drillan/note-mcp/issues/196)
- Playwrightでブラウザログインし、セッションをOSキーチェーンに保存 — [GitHub](https://github.com/drillan/note-mcp)

**shimayuz/note-com-mcp** (Node.js)
- note.comのAPI機能をMCPクライアント（Claude Code等）に公開するサーバー — [Glama](https://glama.ai/mcp/servers/@shimayuz/note-com-mcp/tree)
- .envファイルまたは手動の初回ログインで認証情報を管理 — [Glama](https://glama.ai/mcp/servers/@shimayuz/note-com-mcp/blob/d8a12a82cd1ac18294125b251e690640b810031f/README.md)

**JY8752/note-cli** (Go)
- note.com用のCLIツール。ローカルでMarkdownファイルと画像ファイルを管理するためのもの — [GitHub](https://github.com/JY8752/note-cli)
- 記事のバージョン管理を目的としており、投稿自体はWeb上で手動で行う設計 — [Zenn解説記事](https://zenn.dev/jy8752/articles/bff01aa5e2fcda)

### Inferences
- MCP対応ツールが多いのは、2025〜2026年のAIアシスタント（Claude Code、Cursor等）との連携需要を反映している
- Playwrightベースのツールはnote.comのUI変更に脆弱であり、継続的なメンテナンスが必要
- drillan/note-mcpはコミット数が多く（334）、最も活発に開発されている可能性が高い

### Gaps
- 各リポジトリの最終コミット日を正確に取得できなかった（GitHub APIアクセス制限のため）
- Seleniumベースのnote.com投稿ツールは見つからなかった（Qiita記事でSeleniumは言及されるが、Playwrightが選好されている）


## npm/PyPIパッケージ

### Takeaway
npm上に`note-api-client`と`note-research-cli`の2つのnote.com向けパッケージが存在する。PyPI上にはnote.com向けのパッケージは確認できなかった。

### Cited Findings

**note-api-client** (npm)
- note.comのAPIに簡単にアクセスするためのNode.js/TypeScriptクライアント。Apache-2.0ライセンス — [npm](https://npmjs.com/package/note-api-client)
- 月間ダウンロード数: 814。バージョンは0.0.19〜0.0.30（情報源により異なる）、32バージョンが公開済み — [Socket](https://socket.dev/npm/package/note-api-client); [Ecosyste.ms](https://packages.ecosyste.ms/registries/npmjs.org/packages/note-api-client)

**note-research-cli** (npm)
- note.comの競合調査・下書き管理CLIツール。MITライセンス、バージョン0.2.2 — [Ecosyste.ms](https://packages.ecosyste.ms/registries/npmjs.org/packages/note-research-cli)

### Inferences
- note-api-clientは非公式APIのラッパーである可能性が高い（note.comに公式公開APIは存在しないため）
- PyPIにパッケージがないのは、Python開発者は直接requestsやPlaywrightを使用していることを示唆する

### Gaps
- note-api-clientの具体的な機能（投稿、下書き、読み取り等）の詳細を確認できなかった
- note-api-clientのメンテナンス状況（最終更新日）を正確に確認できなかった


## note.comの利用規約における自動投稿の扱い

### Takeaway
note.comの利用規約には「自動化」「スクレイピング」「API」「ロボット」「bot」を名指しで禁止する条項は存在しない。ただし、「サービスの障害となる行為」「サーバーへの過度な負担」「スパム行為」は禁止されており、note社の裁量で利用停止となりうる。

### Cited Findings

**明示的な禁止条項の不在**
- 規約の4文書に「自動化されたプログラム」「ロボット」「スクレイピング」「API」の語は出てこない — [note記事: 規約分析](https://note.com/cheeky_egret4592/n/n84dd6acd9dc6)
- 「noteの利用規約にはスクレイピングなどを禁止する直接的な記載は見当たりません」 — [GitHub Issue #196](https://github.com/drillan/note-mcp/issues/196)

**関連する禁止事項（総則規約）**
- 第13条（前文）: 「利用者は、他の利用者および当社への迷惑・損害やそのおそれを発生させる行為を行わないでください。」ただし列挙は例示にすぎず「これらに限りません」と明記 — [note記事: 規約分析](https://note.com/cheeky_egret4592/n/n84dd6acd9dc6)
- 第13.1.7条（リスク中）: 「当社のサービスの障害となる行為」を禁止 — [GitHub Issue #196](https://github.com/drillan/note-mcp/issues/196)

**関連する禁止事項（クリエイター規約）**
- 第10.1.4条: 「スパム投稿、スパム行為であると当社が判断した場合」に利用停止 — [note記事: 規約分析](https://note.com/cheeky_egret4592/n/n84dd6acd9dc6)
- 第10.1.7条（リスク中）: 「本サービスのサーバーに過度に負担をかける場合」に利用停止 — [GitHub Issue #196](https://github.com/drillan/note-mcp/issues/196)
- 第10.1.8条（リスク中〜高）: 「本サービスの運営に支障が生じると当社が独自に判断した場合」に利用停止可能 — [GitHub Issue #196](https://github.com/drillan/note-mcp/issues/196)

**違反時の措置**
- 禁止事項に該当すると「利用停止・記事削除・検索結果からの除外」の対象となり、事前通知なしの場合がある — [note記事: 規約分析](https://note.com/cheeky_egret4592/n/n84dd6acd9dc6)

**note社の裁量**
- 判断基準の数値閾値は公開されていない。note社が「運営に支障が生じる」と判断すれば利用停止が可能 — [note記事: 規約分析](https://note.com/cheeky_egret4592/n/n84dd6acd9dc6)

### Inferences
- 自動投稿自体は明示的には禁止されていないが、頻度や方法によっては「サービスの障害」「スパム」「過度な負担」に該当する可能性がある
- note社の裁量が広いため、自動投稿のリスクはゼロではない
- 規約の条項番号は文書の版によって異なる可能性がある

### Gaps
- 利用規約の原文全文を直接取得できなかった（terms.help-note.comが403を返したため）。上記の条項引用はすべて二次情報源からのもの
- コミュニティガイドラインの全文も同様に取得できなかった


## 公式インテグレーション（Zapier、IFTTT、Make等）

### Takeaway
note.comはZapier、IFTTT、Make（Integromat）との公式インテグレーションを提供していない。唯一の公式API連携は法人向け「note pro」プランの「note API」であり、個人開発者は利用できない。

### Cited Findings

**公式API（note API）の概要**
- 2026年10月8日に提供開始。対象は「note pro」利用企業の「ソリューションパートナー」に限定 — [Yahoo Finance IR資料](https://finance-frontend-pc-dist.west.edge.storage-yahoo.jp/disclosure/20261008/20261008547769.pdf)
- 外部サービスからnoteの記事を下書きとして保存可能。ただし「公開や有料記事の設定、見出し画像の設定」は非対応で、noteの編集画面から手動で設定・公開が必要 — [note ヘルプ](https://www.help-note.com/hc/ja/articles/63304278903321)
- 第一弾の連携先はStoryHub株式会社の「StoryHubスタジオ」 — [Oricon](https://www.oricon.co.jp/pressrelease/3027859/)

**note pro MCP（β）**
- 2026年11月提供開始。ChatGPTやClaudeから記事入稿・分析が可能。対象は「note pro」契約企業、追加料金なし — [GameBusiness.jp](https://www.gamebusiness.jp/article/2026/11/26/28861.html)

**Zapier/IFTTT/Make**
- note.comとの公式インテグレーションは確認できなかった。検索結果はすべてEvernote、Zoho Notebook等の別サービスのもの — 検索結果より

### Inferences
- note.comのAPI戦略は法人向けに限定されており、個人開発者向けの公開APIは今後も提供されない可能性がある
- note pro MCPの登場（2026年11月）はAIアシスタント連携への需要を示しているが、個人ユーザーは対象外
- Zapier等のno-codeツールとの連携は、公開APIがない限り実現困難

### Gaps
- note APIの具体的な仕様（エンドポイント、レート制限等）は非公開のため確認できなかった
- ソリューションパートナーの申請条件や費用の詳細は確認できなかった


## 自動投稿によるアカウント凍結事例

### Takeaway
note.comにおける自動投稿によるアカウント凍結の具体的な事例は確認できなかった。他のプラットフォーム（Instagram、Facebook、X）では自動化によるアカウント停止が報告されている。

### Cited Findings
- note.comでの自動投稿によるBAN事例は検索で見つからなかった — 検索結果より
- Instagramでは、AIブラウザエージェントによる投稿で「自動操作の疑い」によりアカウント利用停止（同日解除） — [Zenn記事](https://zenn.dev/dosanko_tousan/articles/508a92ff0eec49)
- Facebookでは、n8nによる自動投稿4〜5日間で約10投稿後にアカウントとページがBAN。「If you still use automation, it basically comes down to luck」 — [n8n Community](https://community.n8n.io/t/anyone-got-banned-by-facebook-for-using-n8n/111111)
- GitHub ActionsからのPlaywright投稿でreCAPTCHAに阻まれ、自動化を断念した開発者の報告あり — [Zenn開発日記](https://zenn.dev/centervil/articles/2025-06-13_105_dev-diary)

### Inferences
- note.comでBAN事例が見つからないのは、自動投稿ユーザー数が少ないか、BANされても公開報告していないためと考えられる
- GitHub Actions等のCI環境からの投稿はreCAPTCHAにより技術的に困難であり、事実上の防御となっている

### Gaps
- note.com運営側の対応方針（自動投稿の検知方法、対応実績等）は不明
- 日本語コミュニティ（5ch、はてなブックマーク等）での議論は十分に調査できなかった


## コミュニティの推奨する安全な自動化プラクティス

### Takeaway
コミュニティでは「下書きまでを自動化し、公開は手動で行う」ことが最も安全なアプローチとして推奨されている。リクエスト間隔を空け、過度な頻度を避けることが重要視されている。

### Cited Findings

**drillan/note-mcp DISCLAIMER.mdの推奨事項**
- 避けるべき行為: 短時間での大量リクエスト、自動的な連続投稿、他者コンテンツの複製 — [GitHub Issue #196](https://github.com/drillan/note-mcp/issues/196)
- リクエスト間隔の目安: 10リクエスト/分以下（著者の提案であり、公式基準ではない） — [GitHub Issue #196](https://github.com/drillan/note-mcp/issues/196)

**個人開発者の判断**
- 「自動化は下書き保存まで。公開は手動で行う」というアプローチを採用 — [note記事: 規約分析](https://note.com/cheeky_egret4592/n/n84dd6acd9dc6)
- リクエスト間にランダムな遅延を追加 — [note記事: 規約分析](https://note.com/cheeky_egret4592/n/n84dd6acd9dc6)
- 自分で投稿頻度の上限を設定 — [note記事: 規約分析](https://note.com/cheeky_egret4592/n/n84dd6acd9dc6)

**技術的な注意点**
- CI環境（GitHub Actions等）からの投稿はreCAPTCHAにより困難 — [Zenn開発日記](https://zenn.dev/centervil/articles/2025-06-13_105_dev-diary)
- 非公式APIは予告なく変更される可能性がある（404エラーの報告あり） — [Zenn開発日記](https://zenn.dev/centervil/articles/2025-04-23_054_dev-diary)
- Playwrightの認証状態ファイルはローカル環境での保管が前提 — [GitHub](https://github.com/Go-555/note-post-mcp)

### Inferences
- 「下書き→手動公開」のパターンは、利用規約リスクを最小化しつつ自動化のメリットを得る最善の妥協点
- ローカル環境（自分のPC）からの実行が最も安全。CI/CD環境からの実行はCAPTCHAリスクが高い
- 公式note API（note pro向け）も下書き保存までしか対応しておらず、公開は手動という設計思想が一貫している
