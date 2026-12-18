# 配布用ZIPを作る: python3 draft-src/make_zip.py
import os, shutil, glob, zipfile
K=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S=os.path.join(K,'.zipstage'); shutil.rmtree(S,ignore_errors=True)
R=os.path.join(S,'AIアプリ依頼文20本')
def cp(src,dst):
    os.makedirs(os.path.dirname(dst),exist_ok=True); shutil.copy(src,dst)
def cpall(pattern,dstdir):
    for f in sorted(glob.glob(pattern)): cp(f,os.path.join(dstdir,os.path.basename(f)))
first=sorted(glob.glob(f'{K}/demos/*.html')+glob.glob(f'{K}/demos-mini/*.html'),key=os.path.basename)
assert len(first)==20
for f in first:
    n=os.path.basename(f)
    cp(f,f'{R}/1_1回目にできたまま/{n}')
    for cand in (f'{K}/safety/fixed/{n}',f'{K}/fixed/{n}',f):
        if os.path.exists(cand): cp(cand,f'{R}/2_最終版（ふだん使うならこちら）/{n}'); break
cpall(f'{K}/prompts/*.txt',f'{R}/3_依頼文'); cpall(f'{K}/prompts-mini/*.txt',f'{R}/3_依頼文')
cpall(f'{K}/fix-requests/*.txt',f'{R}/4_直しの依頼文/1_最初の直し')
cpall(f'{K}/safety/final-requests/*.txt',f'{R}/4_直しの依頼文/2_安全の点検のあとの直し')
cp(f'{K}/tools/依頼文メーカー.html',f'{R}/依頼文メーカー.html')
cpall(f'{K}/addons/requests/*.txt',f'{R}/5_機能を足す/依頼文'); cpall(f'{K}/addons/apps/*.html',f'{R}/5_機能を足す/足したあとの見本')
for d in sorted(glob.glob(f'{K}/sets/*/')):
    name=os.path.basename(d.rstrip('/'))
    for f in sorted(glob.glob(d+'*.txt')+glob.glob(d+'*.html')): cp(f,f'{R}/6_業務セット/{name}/{os.path.basename(f)}')
cp(f'{K}/safety/RESULTS.md',f'{R}/7_安全の点検/点検の結果.txt')
open(f'{R}/使う前のチェック表.txt','w').write('''使う前のチェック表

□ サンプルデータで、ひととおり動かした
□ 合計を1〜2か所、手で確かめた
□ 「書き出す」でファイルができ、「読み込む」で戻ることを確かめた
□ 人からもらったファイルは読み込まない、と決めた
□ いつも開くブラウザを1つに決めた
□ 個人情報を入れてよいか、会社やお店のルールを確認した

おぼえておくこと
・記録は、アプリを開いたブラウザの中にあります。別のブラウザ・別の端末では見えません。
・週に1回「書き出す」でバックアップを取ってください。
・アプリが空っぽで開いたら、何も入力せず、先にバックアップを「読み込む」で戻してください。
''')
open(f'{R}/はじめに読んでください.txt','w').write('''AIアプリ依頼文20本　添付ファイル

・アプリは、.html のファイルをダブルクリック（スマホはファイルアプリから開く）で動きます。インターネットにはつながりません。
・ふだん使うなら「2_最終版」を開いてください。
・「1_1回目にできたまま」は、依頼文を1通送ってできたそのままの版です。記事の「1回目の結果」はこの版のものです。
・入っているデータはすべて架空の見本です。「全部消す」で消せます。
・確かめたのはパソコンのChrome系ブラウザと、その中で再現したスマホの画面幅です。スマホの実機やSafariでは確かめていません。
・作ったAIはClaudeです。同じ依頼文を送っても、同じ画面ができるとは限りません。
''')
out=f'{K}/配布用_AIアプリ依頼文20本.zip'
if os.path.exists(out): os.remove(out)
n=0
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as z:
    for root,_,files in os.walk(S):
        for f in sorted(files):
            p=os.path.join(root,f); z.write(p,os.path.relpath(p,S)); n+=1
shutil.rmtree(S)
print(n,'files',round(os.path.getsize(out)/1e6,2),'MB')
