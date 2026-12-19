# Threads 自動投稿の設定（公式 Threads API）

根拠：Meta for Developers（docs/threads/get-started, get-access-tokens-and-permissions, long-lived-tokens, posts）。2026-12-19 確認。

## オーナーがやること（1回だけ）
1. developers.facebook.com で開発者登録（電話番号の確認がある。WhatsApp に届かないときは時間をおくか SMS を選ぶ）
2. 「アプリを作成」→ ユースケース「Threads API にアクセス」
3. アプリの役割 → 役割 → メンバーを追加 → 「Threads テスター」に自分を追加。Threads の 設定 → アカウント → ウェブサイトのアクセス許可 で招待を承認
4. ユースケース → カスタマイズ → 権限に threads_basic と threads_content_publish
5. トークンを発行（「ユーザートークン生成ツール」。見つからなければ OAuth の認可画面 threads.com/oauth/authorize を使う）
6. **トークンはチャットに貼らない。** 作業環境のメニュー → Edit → Network secrets に、ホスト `graph.threads.com`、Bearer で保存
7. 長期トークンは60日で切れる。50日目ごろに作り直して 6 をやり直す（自動の通知を入れる）

## 自動でやること
- `node src/threads-post.js check` … トークンが使えるか（アカウント名を表示）
- `node src/threads-post.js article /tmp/article-temp.json <記事URL>` … 記事の公開後に、題名・記事内の太字の文・記事リンクで投稿（500字以内、リンク5本以内、同じ記事は2回投稿しない。記録は data/threads-log.json）
- `node src/threads-post.js text docs/threads-posts/NN.txt` … 用意した投稿文（14本）を1日1本
- `--dry` を付けると送らずに中身だけ表示
- 送信は session の proxy 経由（スクリプトが NODE_USE_ENV_PROXY=1 で自分を起動し直す）。トークンはスクリプトもログも読まない

## 投稿でやらないこと
docs/x-launch-kit.md「投稿でやらないこと」と同じ（自動リプライ・同文の連投・今だけ・購入者の声の捏造・自作自演）。
