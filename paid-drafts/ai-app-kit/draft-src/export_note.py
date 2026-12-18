# 下書きMarkdown → note用のブロックJSON（表は画像にする）: python3 draft-src/export_note.py
import re, json, os, html, subprocess
K=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MD=os.path.join(os.path.dirname(K),'AIアプリ依頼文20本.md')
OUT=os.path.join(K,'note-export'); TB=os.path.join(OUT,'tables')
t=open(MD).read()
body=t.split('\n## 無料部分\n')[1].split('\n## 公開前チェック')[0]
lines=body.split('\n')
blocks=[]; tables=[]
def inline(x): return re.sub(r'`([^`]+)`',r'\1',x)
i=0; para=[]
def flush():
    global para
    if para: blocks.append({'t':'p','text':inline('\n'.join(para))}); para=[]
while i<len(lines):
    l=lines[i]
    if l.startswith('```'):
        flush(); j=i+1; buf=[]
        while not lines[j].startswith('```'): buf.append(lines[j]); j+=1
        blocks.append({'t':'code','text':'\n'.join(buf)}); i=j+1; continue
    if l.startswith('|'):
        flush(); rows=[]
        while i<len(lines) and lines[i].startswith('|'):
            rows.append([c.strip() for c in lines[i].strip().strip('|').split('|')]); i+=1
        rows=[r for r in rows if not all(re.fullmatch(r':?-+:?',c) for c in r)]
        n=len(tables)+1; p=f'{TB}/table_{n:02d}.png'; tables.append((p,rows))
        blocks.append({'t':'img','path':p,'alt':'表：'+'・'.join(rows[0])}); continue
    if l.strip()=='' or l.strip()=='---': flush(); i+=1; continue
    if l=='## 有料部分': flush(); blocks.append({'t':'paywall'}); blocks.append({'t':'file','path':f'{K}/配布用_AIアプリ依頼文20本.zip'}); i+=1; continue
    m=re.match(r'!\[(.*?)\]\(ai-app-kit/(.+?)\)\s*$',l)
    if m:
        flush()
        if 'cover_' not in m.group(2): blocks.append({'t':'img','path':f'{K}/{m.group(2)}','alt':m.group(1)})
        i+=1; continue
    if l.startswith('#### '): flush(); blocks.append({'t':'h3','text':l[5:].strip()}); i+=1; continue
    if l.startswith('### '): flush(); blocks.append({'t':'h2','text':l[4:].strip()}); i+=1; continue
    if l.startswith('> '):
        flush(); buf=[]
        while i<len(lines) and lines[i].startswith('>'): buf.append(lines[i][1:].strip()); i+=1
        blocks.append({'t':'quote','text':inline('\n'.join(buf))}); continue
    if re.match(r'\s*- ',l):
        flush(); items=[]
        while i<len(lines) and re.match(r'\s*- ',lines[i]):
            x=re.sub(r'^\s*- ','',lines[i]); x=re.sub(r'^\[ \] ','□ ',x)
            if lines[i].startswith('  ') and items: items[-1]+='\n・'+inline(x)
            else: items.append(inline(x))
            i+=1
        blocks.append({'t':'ul','items':items}); continue
    if re.match(r'\d+\. ',l):
        flush(); items=[]
        while i<len(lines) and re.match(r'\d+\. ',lines[i]): items.append(inline(re.sub(r'^\d+\. ','',lines[i]))); i+=1
        blocks.append({'t':'ol','items':items}); continue
    para.append(l); i+=1
flush()
assert sum(b['t']=='paywall' for b in blocks)==1
for b in blocks:
    if b['t'] in('img','file'): assert os.path.exists(b['path']) or '/tables/' in b['path'], b['path']
def cell(c):
    c=re.sub(r'\[([^\]]+)\]\([^)]+\)',r'\1',c); c=html.escape(c); return re.sub(r'\*\*(.+?)\*\*',r'<b>\1</b>',c)
pages=[]
for p,rows in tables:
    h='<table><tr>'+''.join(f'<th>{cell(c)}</th>' for c in rows[0])+'</tr>'+''.join('<tr>'+''.join(f'<td>{cell(c)}</td>' for c in r)+'</tr>' for r in rows[1:])+'</table>'
    pages.append({'path':p,'html':h,'cols':len(rows[0])})
json.dump(pages,open(f'{OUT}/tables.json','w'),ensure_ascii=False)
tags=re.search(r'## ハッシュタグ.*?\n(.+)',t).group(1).split()
tags=[x.lstrip('#') for x in tags if x.startswith('#') and 'ChatGPT' not in x]
art={'title':'AIでアプリを作る依頼文20本｜家計簿・顧客管理・予約台帳の動く見本つき【非エンジニア向け】','price':1480,'refundable':True,
     'hashtags':tags,'cover':f'{K}/images/cover_B.png','blocks':blocks}
json.dump(art,open(f'{OUT}/article.json','w'),ensure_ascii=False,indent=1)
from collections import Counter
print(Counter(b['t'] for b in blocks), 'tables',len(tables),'tags',len(tags),tags)
