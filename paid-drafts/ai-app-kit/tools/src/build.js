const fs=require('fs'),path=require('path');
const K='/home/user/AI/paid-drafts/ai-app-kit';
const names={ '01':'家計簿','02':'顧客管理','03':'案件ボード','04':'備品・在庫管理','05':'予約受付','06':'見積書・請求書','07':'日報','08':'シフト表','09':'自動応答の練習台','10':'習慣トラッカー','11':'割り勘計算','12':'持ち物チェック','13':'単語帳','14':'集中タイマー','15':'出欠表','16':'売上日計表','17':'原価計算','18':'読書記録','19':'体重グラフ','20':'くじ引き'};
const life=['01','10','11','12','13','18','19'];
const re=/^(.*?)\n\n# 作るもの\n(.*?)\n\n# 使う場面\n(.*?)\n\n# ほしい機能\n(.*?)\n\n# 守ってほしい条件\n(.*)\n$/s;
const presets=[];
for(const d of ['prompts','prompts-mini']) for(const f of fs.readdirSync(path.join(K,d)).sort()){
  const id=f.slice(0,2); if(id==='00')continue;
  const m=fs.readFileSync(path.join(K,d,f),'utf8').match(re);
  presets.push({id,name:names[id],g:life.includes(id)?'life':'work',what:m[2],scene:m[3],feats:m[4].split('\n').map(x=>x.replace(/^\d+\. /,''))});
}
const conds=fs.readFileSync(path.join(K,'prompts/00_穴埋めの型.txt'),'utf8').match(re)[5].split('\n').map(x=>x.replace(/^- /,''));
if(presets.length!==20||conds.length!==10)throw new Error('count');
let t=fs.readFileSync(path.join(__dirname,'template.html'),'utf8');
const js=o=>JSON.stringify(o).replace(/</g,'\\u003c');
t=t.replace('/*PRESETS*/[]',()=>js(presets)).replace('/*CONDS*/[]',()=>js(conds));
fs.mkdirSync(path.join(K,'tools'),{recursive:true});
fs.writeFileSync(path.join(K,'tools/依頼文メーカー.html'),t);
console.log('built',t.length);
