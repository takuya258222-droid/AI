const {chromium}=require('/home/user/AI/node_modules/playwright');
const fs=require('fs'),path=require('path');
const K='/home/user/AI/paid-drafts/ai-app-kit';
const URL='file://'+encodeURI(K+'/tools/依頼文メーカー.html');
let fails=0; const ok=(c,m)=>{ if(!c){fails++;console.log('FAIL',m);} else console.log('ok  ',m); };
(async()=>{
  const b=await chromium.launch({args:['--lang=ja-JP']});
  const mk=async(vp,extra={})=>{ const c=await b.newContext({locale:'ja-JP',timezoneId:'Asia/Tokyo',offline:true,viewport:vp,acceptDownloads:true,...extra});
    await c.grantPermissions(['clipboard-read','clipboard-write']).catch(()=>{}); const p=await c.newPage(); const errs=[]; const reqs=[];
    p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errs.push(m.text())}); p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
    p.on('request',r=>{ if(!r.url().startsWith('file:')&&!r.url().startsWith('blob:')&&!r.url().startsWith('data:')) reqs.push(r.url()); });
    await p.goto(URL); return {c,p,errs,reqs}; };
  const {c,p,errs,reqs}=await mk({width:1280,height:800});
  const prev=()=>p.$eval('#preview',e=>e.textContent);
  // 00 template
  ok(await prev()===fs.readFileSync(K+'/prompts/00_穴埋めの型.txt','utf8'),'blank == 00_穴埋めの型.txt');
  ok((await p.$$eval('.note:not(.ok)',e=>e.length))>=3,'blank shows warnings');
  // 20 presets
  const files=[...fs.readdirSync(K+'/prompts').map(f=>'prompts/'+f),...fs.readdirSync(K+'/prompts-mini').map(f=>'prompts-mini/'+f)].filter(f=>!/00_/.test(f)).sort((a,b)=>path.basename(a).localeCompare(path.basename(b)));
  ok(files.length===20,'20 source files'); let exact=0;
  for(const f of files){ const id=path.basename(f).slice(0,2); const src=fs.readFileSync(K+'/'+f,'utf8');
    await p.click(`.pre[data-preset="${id}"]`);
    const pv=await prev(); await p.click('#btnCopy'); await p.waitForTimeout(60); const clip=await p.evaluate(()=>navigator.clipboard.readText());
    const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#btnSave')]); const saved=fs.readFileSync(await dl.path(),'utf8');
    const good=pv===src&&clip===src&&saved===src; if(good)exact++; else console.log('FAIL preset',f,pv===src,clip===src,saved===src);
    const warn=await p.$$eval('.note:not(.ok)',e=>e.map(x=>x.textContent)); if(warn.length){fails++;console.log('FAIL warn on preset',id,warn);}
    if(id==='05') ok(dl.suggestedFilename()==='依頼文_予約受付.txt','download name '+dl.suggestedFilename());
    ok(await p.$eval('#veil',e=>e.hidden),'no confirm when not dirty '+id) ;
  }
  ok(exact===20,`preset exact match (preview+clipboard+saved file): ${exact}/20`);
  // editing
  await p.click('.pre[data-preset="01"]');
  await p.fill('#what','わが家の家計簿'); ok((await prev()).includes('# 作るもの\nわが家の家計簿\n'),'edit what');
  await p.fill('#featList textarea[data-i="0"]','入力：テスト'); ok((await prev()).includes('1. 入力：テスト\n2. 一覧'),'edit feature');
  await p.click('button[data-act="down"][data-i="0"]'); let t=await prev(); ok(/1\. 一覧：.*\n2\. 入力：テスト\n3\. 集計/.test(t),'move down renumbers');
  await p.click('button[data-act="up"][data-i="1"]'); t=await prev(); ok(t.includes('1. 入力：テスト\n2. 一覧'),'move up');
  await p.click('button[data-act="del"][data-i="0"]'); t=await prev(); ok(/機能\n1\. 一覧：[^\n]*\n2\. 集計：[^\n]*\n3\. 予算：[^\n]*\n4\. 推移：[^\n]*\n\n#/.test(t),'delete renumbers');
  await p.click('#quickBox .chip >> text=検索としぼり込み'); await p.click('#quickBox .chip >> text=印刷用の画面'); t=await prev();
  ok(/5\. 検索：ことばを入れて検索でき[^\n]*\n6\. 印刷：A4/.test(t),'one-tap features appended + numbered');
  ok(await p.$eval('#quickBox .chip[data-q="0"]',e=>e.getAttribute('aria-pressed'))==='true','chip pressed state');
  ok((await p.$$eval('#preview .fl',e=>e.length))===1,'new line flashes');
  await p.click('#quickBox .chip >> text=検索としぼり込み'); t=await prev(); ok(!t.includes('検索：ことば')&&t.includes('5. 印刷：A4'),'one-tap toggles off');
  await p.click('#btnAddFeat'); await p.keyboard.type('自分で足した機能'); t=await prev(); ok(t.includes('6. 自分で足した機能'),'add feature row + type');
  await p.keyboard.press('Enter'); ok(await p.$$eval('#featList li',e=>e.length)===7,'Enter adds a row'); t=await prev(); ok(!/7\. /.test(t),'empty row not output');
  // scene guide
  await p.fill('#who','ひとりで美容室をやっている私'); await p.fill('#when','予約の電話を受けたとき'); await p.fill('#pain','紙の予約帳だと重なりに気づけないこと。');
  t=await prev(); ok(t.includes('# 使う場面\nひとりで美容室をやっている私が使います。使うのは、予約の電話を受けたときです。いま困っているのは、紙の予約帳だと重なりに気づけないことです。\n'),'scene composed');
  await p.fill('#scene','自由に書いた文。'); ok((await prev()).includes('# 使う場面\n自由に書いた文。\n'),'scene direct edit');
  // conditions
  await p.click('.cond >> nth=7'); t=await prev(); ok(!t.includes('白をベース')&&t.includes('- 説明は省略せず'),'uncheck condition removes line');
  await p.click('.cond >> nth=0'); ok((await p.$$eval('.note:not(.ok)',e=>e.map(x=>x.textContent).join())).includes('外すと'),'warn on unchecking key condition'); await p.click('.cond >> nth=0');
  await p.click('#btnAddExtra'); await p.keyboard.type('色は緑にしてください。'); await p.click('#extraQuick .chip >> nth=1'); t=await prev();
  ok(t.endsWith('- 色は緑にしてください。\n- 印刷したとき、A4の紙1枚に収まるようにしてください。\n'),'custom conditions appended');
  // warnings: >10
  for(let i=0;i<6;i++){ await p.click('#btnAddFeat'); await p.keyboard.type('追加'+i); }
  let w=await p.$$eval('.note:not(.ok)',e=>e.map(x=>x.textContent).join('|')); ok(/機能が1[1-9]個/.test(w)&&w.includes('直し・追加を頼む'),'warn >10 features');
  // dirty confirm on preset switch
  await p.click('.pre[data-preset="03"]'); ok(!(await p.$eval('#veil',e=>e.hidden)),'confirm when dirty'); await p.click('#dlgNo'); ok((await prev()).includes('わが家の家計簿'),'cancel keeps content');
  // autosave + reload
  const before=await prev(); await p.waitForTimeout(300); await p.reload(); ok(await prev()===before,'autosave survives reload'); ok(await p.inputValue('#who')==='ひとりで美容室をやっている私','guide inputs restored');
  ok(await p.$eval('.pre[data-preset="01"]',e=>e.getAttribute('aria-pressed'))==='true','preset mark restored');
  // warnings <2, empty scene
  await p.click('#preBlank'); await p.click('#dlgYes'); w=await p.$$eval('.note:not(.ok)',e=>e.map(x=>x.textContent).join('|')); ok(w.includes('機能が0個')&&w.includes('「使う場面」が空'),'warn <2 features & empty scene');
  await p.fill('#featList textarea[data-i="0"]','ひとつだけ'); w=await p.$$eval('.note:not(.ok)',e=>e.map(x=>x.textContent).join('|')); ok(w.includes('機能が1個'),'warn 1 feature');
  // fix tab
  await p.click('#tabFix'); t=await prev(); const FH='前に作ってもらったアプリを使ってみたら、下の点が気になりました。直したものを、ファイルの中身を最初から最後まで全部書いて出してください。ほかの部分は変えないでください。';
  ok(t.startsWith(FH+'\n\n1. '),'fix opening line');
  const syms=await p.$$eval('.sym',e=>e.map(x=>x.dataset.sym)); ok(syms.length===9,'9 symptoms');
  for(const s of syms){ await p.click(`.sym[data-sym="${s}"]`); const ins=await p.$$('#fixBox .inp'); ok(ins.length>=1&&ins.length<=3,`symptom ${s}: ${ins.length} blanks`);
    for(let i=0;i<ins.length;i++) await ins[i].fill('あ'+i); t=await prev(); ok(!t.includes('【')&&t.length>40&&(s==='cut'?!t.startsWith(FH):t.startsWith(FH+'\n\n1. ')),`symptom ${s} output: `+t.split('\n').pop()||t);
    console.log('     >',t.trim().split('\n').pop());
    await p.click('[data-fre="0"]'); }
  await p.click('.sym[data-sym="button"]'); await p.fill('#fx0a','保存する'); t=await prev(); ok(t.includes('1. 「保存する」ボタンを押しても、何も起きません。押したら、【どうなってほしいか】ようにしてください。'),'fix blanks show placeholder');
  ok((await p.$$eval('.note:not(.ok)',e=>e.map(x=>x.textContent).join())).includes('空いています'),'fix warn on blank');
  await p.fill('#fx0b','入力した内容が一覧に足される'); await p.click('#btnAddFix'); await p.click('.sym[data-sym="calc"]'); await p.fill('#fx1a','今月の合計'); await p.fill('#fx1b','1,000円と2,500円を入れると3,000円'); await p.fill('#fx1c','3,500円');
  t=await prev(); ok(/\n\n1\. 「保存する」ボタン[^\n]*\n2\. 「今月の合計」の計算が合いません。1,000円と2,500円を入れると3,000円と出ますが、正しくは3,500円のはずです。[^\n]*\n$/.test(t),'two fix items numbered');
  await p.click('#btnCopy'); await p.waitForTimeout(60); ok(await p.evaluate(()=>navigator.clipboard.readText())===t,'fix copy');
  const [dl2]=await Promise.all([p.waitForEvent('download'),p.click('#btnSave')]); ok(dl2.suggestedFilename()==='直しの依頼文.txt'&&fs.readFileSync(await dl2.path(),'utf8')===t,'fix save');
  await p.waitForTimeout(300); await p.reload(); ok(await prev()===t&&!(await p.$eval('#paneFix',e=>e.hidden)),'fix tab autosave survives reload');
  // reset
  await p.click('#btnReset'); await p.click('#dlgYes'); await p.click('#tabMake'); ok(await prev()===fs.readFileSync(K+'/prompts/00_穴埋めの型.txt','utf8'),'reset returns to blank');
  await p.waitForTimeout(300); ok(errs.length===0,'no console errors (pc): '+errs.join(' / ')); ok(reqs.length===0,'no external requests: '+reqs.join());
  await c.close();
  // fallback copy when clipboard API missing
  { const c2=await b.newContext({locale:'ja-JP',offline:true,viewport:{width:1280,height:800}}); await c2.grantPermissions(['clipboard-read','clipboard-write']); const p2=await c2.newPage();
    await p2.addInitScript(()=>{ const real=navigator.clipboard.readText.bind(navigator.clipboard); window.__read=real; Object.defineProperty(navigator,'clipboard',{value:{writeText:()=>Promise.reject(new Error('blocked'))},configurable:true}); });
    await p2.goto(URL); await p2.click('.pre[data-preset="07"]'); await p2.click('#btnCopy'); await p2.waitForTimeout(100);
    ok(await p2.$eval('#copyLabel',e=>e.textContent)==='コピーしました','fallback (execCommand) path reports success');
    const got=await p2.evaluate(()=>window.__read()).catch(e=>'ERR '+e.message); ok(got===fs.readFileSync(K+'/prompts/07_日報.txt','utf8'),'fallback copy content exact'); await c2.close(); }
  // phone
  const m=await mk({width:390,height:844},{deviceScaleFactor:2,isMobile:true,hasTouch:true});
  const chk=async(label)=>{ const r=await m.p.evaluate(()=>{ const de=document.documentElement; const small=[]; document.querySelectorAll('button,input:not([type=checkbox]),textarea,select,a,label.cond').forEach(e=>{ if(!e.offsetParent)return; const r=e.getBoundingClientRect(); if(r.height<40||r.width<40) small.push((e.id||e.className||e.tagName)+' '+Math.round(r.width)+'x'+Math.round(r.height)); if(r.right>innerWidth+1||r.left<-1) small.push('OVER '+(e.id||e.className)); }); return {sw:de.scrollWidth,cw:de.clientWidth,small}; });
    ok(r.sw<=r.cw,`${label}: no horizontal overflow (${r.sw}/${r.cw})`); ok(r.small.length===0,`${label}: tap targets >=40px `+r.small.join(', ')); };
  await chk('phone blank'); await m.p.tap('.pre[data-preset="09"]'); await m.p.tap('#quickBox .chip >> nth=7'); await m.p.tap('#btnAddExtra'); await chk('phone preset09');
  await m.p.tap('#btnCopy2'); await m.p.waitForTimeout(80); ok((await m.p.evaluate(()=>navigator.clipboard.readText())).includes('期限のお知らせ'),'phone bar copy');
  await m.p.tap('#tabFix'); await chk('phone fix picker'); await m.p.tap('.sym[data-sym="calc"]'); await m.p.tap('#btnAddFix'); await chk('phone fix fields');
  await m.p.tap('#btnReset'); await chk('phone dialog'); await m.p.tap('#dlgNo');
  ok(m.errs.length===0,'no console errors (phone): '+m.errs.join(' / '));
  await m.c.close();
  // pc tap targets too
  await b.close(); console.log(fails?`\n${fails} FAILED`:'\nALL PASSED');
})().catch(e=>{console.error(e);process.exit(1)});
