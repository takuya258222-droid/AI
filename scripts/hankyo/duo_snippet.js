/* ===== 反響管理サイトとの受け渡し（掘り起こしSMSボタンに貼る） =====
 * fsHankyo()        … 配信停止の番号とエントリー一覧を受け取る
 * fsHankyo(rows)    … 送信記録 rows を保存してから、同じ一覧を受け取る
 * 必ずクリックの中で呼ぶ（別ウィンドウを開くため。クリック外だとブラウザに止められる）
 * 返り値: Promise<{ ng:["09012345678",…], entries:[{date,phone,name,src},…], saved:保存件数|null }>
 */
var FS_HANKYO_URL = 'https://script.google.com/a/macros/kikari.co.jp/s/AKfycbwxeZzgrgeI0U8d9ZPtD6lsYGe5P_Aycy8XG2qlCdJwquqVf8_sZsHF0hfSaKjXkm_0/exec?action=bridge';
function fsHankyo(sentRows) {
  return new Promise(function (resolve, reject) {
    var w = window.open(FS_HANKYO_URL, 'fsHankyo', 'width=420,height=300');
    if (!w) { reject(new Error('別ウィンドウを開けませんでした（ポップアップを許可してください）')); return; }
    var data = null;
    var finish = function (err, val) {
      window.removeEventListener('message', on); clearTimeout(timer);
      try { w.close(); } catch (e) {}
      if (err) reject(err); else resolve(val);
    };
    var timer = setTimeout(function () { finish(new Error('反響管理から応答がありません（社内アカウントでログインしているか確認）')); }, 60000);
    var on = function (e) {
      var host = ''; try { host = new URL(e.origin).hostname; } catch (x) {}
      if (!/(^|\.)googleusercontent\.com$/.test(host) || !e.data || e.data.fs !== 'hankyo') return;
      if (e.data.type === 'data') {
        data = e.data;
        if (sentRows && sentRows.length) e.source.postMessage({ fs: 'hankyo', type: 'sent', rows: sentRows }, e.origin);
        else finish(null, { ng: data.ng, entries: data.entries, saved: null });
      } else if (e.data.type === 'sent-ok') {
        finish(null, { ng: data.ng, entries: data.entries, saved: e.data.saved });
      }
    };
    window.addEventListener('message', on);
  });
}
/* 反響管理から開かれたときの目印を読む：#fs_tel=電話番号（その人で絞り込む）／#fs_dig=1（パネルをすぐ出す） */
function fsHankyoHash() {
  var m = /[#&]fs_tel=(\d{10,11})/.exec(location.hash), d = /[#&]fs_dig=1/.test(location.hash);
  return { tel: m ? m[1] : '', dig: d };
}
