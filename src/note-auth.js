const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");

const AUTH_FILE = path.join(__dirname, "..", "config", "note-auth.json");

async function saveAuth() {
  console.log("=== note.com 認証情報の保存 ===\n");
  console.log("ブラウザが開きます。手動でnote.comにログインしてください。");
  console.log("ログイン完了後、ブラウザを閉じるとCookieが保存されます。\n");

  const browser = await chromium.launch({
    headless: false,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  const context = await browser.newContext({
    locale: "ja-JP",
    viewport: { width: 1280, height: 900 },
  });

  const page = await context.newPage();
  await page.goto("https://note.com/login");

  console.log("⏳ ログインを待機中...");
  console.log("   ログインしたらブラウザを閉じてください。\n");

  try {
    await page.waitForURL("**/note.com/**", {
      timeout: 300000,
      waitUntil: "networkidle",
    });

    // Wait until we're no longer on the login page
    while (page.url().includes("/login")) {
      await new Promise((r) => setTimeout(r, 2000));
    }
    console.log(`✅ ログイン検出: ${page.url()}`);

    // Wait a bit for all cookies to settle
    await new Promise((r) => setTimeout(r, 3000));
  } catch {
    // Browser was closed manually
  }

  try {
    const storageState = await context.storageState();
    fs.mkdirSync(path.dirname(AUTH_FILE), { recursive: true });
    fs.writeFileSync(AUTH_FILE, JSON.stringify(storageState, null, 2));
    console.log(`\n✅ 認証情報を保存しました: ${AUTH_FILE}`);
    console.log(`   Cookie数: ${storageState.cookies.length}`);
  } catch {
    console.log("\n⚠️  ブラウザが閉じられました。認証情報の保存をスキップ。");
  }

  await browser.close().catch(() => {});
}

async function saveAuthHeadless() {
  console.log("=== note.com 認証情報の保存（ヘッドレスモード） ===\n");
  console.log("ヘッドレス環境では手動ログインできません。");
  console.log("以下の方法で認証情報を準備してください:\n");
  console.log("方法1: ローカルPCで `node src/note-auth.js` を実行してログイン");
  console.log("方法2: ブラウザのDevToolsからCookieを手動コピー\n");
  console.log("--- Cookie手動設定の手順 ---");
  console.log("1. ブラウザでnote.comにログイン");
  console.log("2. DevTools > Application > Cookies > note.com を開く");
  console.log("3. 以下のコマンドを実行:\n");
  console.log(
    `   node -e "
   const fs = require('fs');
   const state = {
     cookies: [
       { name: '_note_session_v5', value: 'YOUR_SESSION_VALUE', domain: '.note.com', path: '/' },
       { name: 'note_gql_auth_token', value: 'YOUR_TOKEN', domain: '.note.com', path: '/' },
     ],
     origins: []
   };
   fs.writeFileSync('config/note-auth.json', JSON.stringify(state, null, 2));
   console.log('Saved!');
   "`
  );
}

const isHeadless =
  !process.env.DISPLAY && process.platform === "linux" && !process.env.WAYLAND_DISPLAY;

if (isHeadless) {
  saveAuthHeadless();
} else {
  saveAuth().catch(console.error);
}
