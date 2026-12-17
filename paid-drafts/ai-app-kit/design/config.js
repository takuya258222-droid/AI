// 画像システムの設定。文言・章タイトル・相場データはすべてここで差し替える。
const path = require('path');
const ROOT = path.resolve(__dirname, '..');

// ---- アプリ一覧 -------------------------------------------------------------
// steps: サンプルデータ投入後に行う操作。{tab:'タブ名'} {click:'セレクタ'} {fill:['セレクタ','文字']}
//        {scrollTo:'セレクタ'} {at:'見出しの文字'}（その見出しまで送る） {wait:ミリ秒}。pc / sp を分けたいときは pcSteps / spSteps。
const APPS = [
  { id: '01', dir: 'demos', file: '01_家計簿.html', name: '家計簿', cat: '暮らし', clock: '2026-12-28T12:00:00+09:00',
    can: '支出を入れるだけで、今月の残りと予算の進み具合が見える',
    tags: ['暮らし', '予算', '月ごとのグラフ'] },
  { id: '02', dir: 'demos', file: '02_顧客管理.html', name: '顧客管理', cat: '仕事',
    can: '今日連絡する相手が、おくれている順に並ぶ',
    tags: ['仕事', '連絡もれ防止', '検索としぼりこみ'], steps: [{ tab: '今日やること' }] },
  { id: '03', dir: 'demos', file: '03_案件ボード.html', name: '案件ボード', cat: '仕事', pcView: { width: 1280, height: 800 },
    can: '仕事をカードにして、進み具合を列で動かす',
    tags: ['仕事', '期限の色分け', '担当でしぼる'] },
  { id: '04', dir: 'demos', file: '04_備品在庫管理.html', name: '備品・在庫管理', cat: 'お店',
    can: '足りなくなりそうな品目が、発注リストに自動で並ぶ',
    tags: ['お店', '発注リスト', '入出庫の履歴'], steps: [{ tab: '品目' }] },
  { id: '05', dir: 'demos', file: '05_予約受付.html', name: '予約管理', cat: 'お店',
    can: '30分きざみの予約表で、空き時間と今週の予約数がわかる',
    tags: ['お店', '週の予約表', 'メニュー設定'], steps: [{ tab: '予約表' }] },
  { id: '06', dir: 'demos', file: '06_見積請求書.html', name: '見積書・請求書づくり', short: '見積・請求書', cat: '仕事',
    can: '見積書をそのまま請求書に変えて、印刷やPDF保存ができる',
    tags: ['仕事', '金額の自動計算', '印刷・PDF保存'], pcSteps: [{ tab: '書類の一覧' }, { click: 'button:has-text("開く・直す")' }, { at: '仕上がり' }], spSteps: [{ tab: '書類の一覧' }] },
  { id: '07', dir: 'demos', file: '07_日報.html', name: '日報', cat: '仕事',
    can: '毎日の作業時間が、週のまとめに自動で集計される',
    tags: ['仕事', '週のまとめ', '文章をコピー'], pcSteps: [{ tab: '週のまとめ' }], spSteps: [{ tab: '一覧' }] },
  { id: '08', dir: 'demos', file: '08_シフト表.html', name: 'シフト表', cat: 'お店',
    can: '人数が足りない曜日が、赤く目立つ',
    tags: ['お店', '週ごとの表', '印刷'], spSteps: [{ at: '集計（この週）' }] },
  { id: '09', dir: 'demos', file: '09_自動応答シミュレーター.html', name: '自動応答の練習台', cat: 'お店',
    can: 'ことばに合わせた返事のルールを、チャットで試せる',
    tags: ['お店', '返事のルール', 'ためし打ち'],
    steps: [{ tab: 'チャット' },
      { fill: ['#chatInput', '営業時間は？'] }, { click: '#sendBtn' },
      { fill: ['#chatInput', '予約したい'] }, { click: '#sendBtn' }] },
  { id: '10', dir: 'demos', file: '10_習慣トラッカー.html', name: '習慣トラッカー', cat: '暮らし',
    can: '押すだけで記録。続いた日数と今週の達成率が見える',
    tags: ['暮らし', 'カレンダー', '達成率'], pcSteps: [{ tab: '今日' }, { click: '#todayList button >> nth=0' }, { click: '#todayList button >> nth=1' }], spSteps: [{ tab: 'カレンダー' }] },

  { id: '11', dir: 'demos-mini', file: '11_割り勘計算.html', name: '割り勘計算', cat: '暮らし',
    can: '誰が誰にいくら払えばいいかを、すぐに出す', tags: ['暮らし', '旅行・飲み会', '精算'], steps: [{ at: '精算の結果' }] },
  { id: '12', dir: 'demos-mini', file: '12_持ち物チェック.html', name: '持ち物チェック', cat: '暮らし',
    can: '押すだけでチェック。残りの数が大きく出る', tags: ['暮らし', '旅行・出張', 'リストの使い回し'] },
  { id: '13', dir: 'demos-mini', file: '13_単語帳.html', name: '単語帳', cat: '暮らし',
    can: '「まだ」のカードだけ、くり返し出てくる', tags: ['暮らし', '暗記', 'まとめて登録'], steps: [{ click: 'button:has-text("10枚だけ")' }] },
  { id: '14', dir: 'demos-mini', file: '14_集中タイマー.html', name: '集中タイマー', cat: '仕事',
    can: '25分集中して5分休む。何に使ったかも残る', tags: ['仕事', '時間を区切る', '作業の記録'] },
  { id: '15', dir: 'demos-mini', file: '15_出欠表.html', name: '出欠表', cat: '仕事',
    can: '出席・欠席・未回答の人数が、すぐにわかる', tags: ['仕事', 'イベント', '受付'] },
  { id: '16', dir: 'demos-mini', file: '16_売上日計表.html', name: '売上日計表', cat: 'お店',
    can: '毎日の売上を入れて、月の目標までの進み具合を見る', tags: ['お店', '売上', '月の目標'], pcSteps: [{ at: 'この月のまとめ' }], spSteps: [{ at: '日ごとの売上グラフ' }] },
  { id: '17', dir: 'demos-mini', file: '17_原価計算.html', name: '原価計算', cat: 'お店',
    can: '材料費から、原価率と1つあたりの利益を出す', tags: ['お店', 'メニュー', '原価率'], steps: [{ at: 'メニューの原価を計算' }] },
  { id: '18', dir: 'demos-mini', file: '18_読書記録.html', name: '読書記録', cat: '暮らし',
    can: '読んだ本と感想を残して、年の冊数をふり返る', tags: ['暮らし', '感想', '年間の目標'] },
  { id: '19', dir: 'demos-mini', file: '19_体重グラフ.html', name: '体重グラフ', cat: '暮らし',
    can: '毎朝入れるだけで、折れ線グラフと目標の線が出る', tags: ['暮らし', '折れ線グラフ', '目標'], pcSteps: [{ at: '7日間の平均' }], spSteps: [{ at: 'グラフ' }] },
  { id: '20', dir: 'demos-mini', file: '20_くじ引き.html', name: 'くじ引き', cat: '仕事',
    can: '当番や順番、グループ分けを公平に決める', tags: ['仕事', '当番決め', 'グループ分け'], steps: [{ click: '#btnPick' }, { wait: 3500 }] },
];

// ---- 表紙 -------------------------------------------------------------------
const COVER = {
  sub: 'プログラミングなしで作る自分用アプリ',
  badge: '指示文20本つき',
  A: { main: ['アプリ、', '頼んだら出てきた。'], pc: '03', sp: '10' },
  B: { main: ['外注せずに、', 'AIに頼む。'], pc: '05', sp: '01' },
  C: { main: ['20本、全部', 'AIに作らせた。'], apps: ['01', '03', '05', '08', '02', '04'] },
};

// ---- 章バナー ---------------------------------------------------------------
const CHAPTERS = [
  { label: '第1章', title: '最初の1本を動かす' },
  { label: '第2章', title: '頼み方の型' },
  { label: '第3章', title: '仕事とお店の道具10本' },
  { label: '第4章', title: '暮らしと小さな道具10本' },
  { label: '第5章', title: '直してもらうときの言い回し' },
  { label: '第6章', title: '20本を試した全記録' },
  { label: '第7章', title: 'データの置き場所と守り方' },
  { label: '第8章', title: 'こんなこともできる' },
  { label: '第9章', title: '外注・既製品・自作の比べ方' },
];

// ---- 外注相場（単位：万円）。lo〜hi の幅。open:true は「以上」。dots は点で示す値 -------
const COSTS = {
  title: '同じようなものを外注すると、いくらかかるか',
  note: '近い種類の公開相場。機能・規模で大きく変わります',
  rows: [
    { label: 'アプリ開発全般', dots: [290, 420], text: '中央値 290万円 ／ 平均 420万円前後', key: true },
    { label: '業務系アプリ', lo: 50, hi: 800, open: true, text: '50万〜800万円以上' },
    { label: '日報管理（スクラッチ）', lo: 300, hi: 500, text: '300万〜500万円' },
    { label: '予約システム（標準）', lo: 150, hi: 300, text: '150万〜300万円前後' },
    { label: '予約システム（シンプル）', lo: 50, hi: 100, text: '50万〜100万円前後' },
    { label: '顧客管理（スクラッチ）', dots: [100], text: '100万円程度' },
    { label: 'Excelマクロ（設計から）', lo: 10, hi: 100, text: '10万〜100万円' },
    { label: 'Excelマクロ・VBA', lo: 5, hi: 10, text: '5万〜10万円' },
  ],
  sources: 'アプリ開発全般＝PRONIアイミツの取引データ／日報・顧客管理＝発注ナビ／Excelマクロ・VBA＝クラウドワークス／業務系アプリ・予約システム＝PRONIアイミツ',
};

module.exports = { ROOT, APPS, COVER, CHAPTERS, COSTS };
