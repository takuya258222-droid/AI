"""Muse×Claude 有料note：画像・特典ZIP・article.json を作る。
python3 paid-drafts/muse-claude/build.py
"""
import json, os, sys, zipfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gfx
from content import OPS, COMMON_PROMPTS, DIVISION, CHECKLIST, SCHEDULE, count_prompts
from meta import META, USES
NCHECK = sum(len(i) for _, i in CHECKLIST)

K = os.path.dirname(os.path.abspath(__file__))
IMG = f'{K}/images'; OUT = f'{K}/note-export'; GEN = f'{IMG}/gen'
os.makedirs(OUT, exist_ok=True); os.makedirs(GEN, exist_ok=True)
N = count_prompts()
CODE = 'P5TK5D'; JOIN = 'https://muse.ai/join'
TITLE = f'AI副業、指示出しで止まってない？ Muse×Claude 7日間実装プラン｜判断表・引き継ぎテンプレ・指示文{N}本'
CREDIT = '画像：Museのアバター（Museで生成）。本記事はMeta社・Anthropic社とは関係のない個人の解説です。'

# ---------- images ----------
def g(name): return f'{GEN}/{name}.png'

def ill(name, src, cap):
    gfx.illust(g(name), f'{IMG}/{src}', cap, h=900)
    return g(name)

ill('il_hero', 'avatar_night.jpg', '夜のうちにMuseが準備し、朝にあなたが承認する。' + CREDIT)
ill('il_threads', 'avatar_posting.jpg', 'Threads運用：下書き・画像・承認カードまでMuse。' + CREDIT)
ill('il_sales', 'avatar_sales.jpg', '営業：見込み客探しと原稿づくりはMuse、送るのはあなた。' + CREDIT)
ill('il_joy', 'avatar_joy.jpg', CREDIT)
ill('il_avatar', 'muse_avatar_owner.jpg', 'これがMuseのアバター。' + CREDIT)
for n, src, cap in [('il_setup', 'avatar_setup.jpg', '初期設定：最初の30分で、つなぐものと確認の設定を決める。'), ('il_jobs', 'avatar_jobs.jpg', '定期ジョブ：時刻と「どこまでやるか」を決めて任せる。'), ('il_proposal', 'avatar_proposal.jpg', '提案：下書きはMuse、送信ボタンはあなた。'), ('il_research', 'avatar_research.jpg', '調査：数字は出典と日付つきで集める。')]:
    gfx.illust(g(n), f'{IMG}/{src}', cap + CREDIT)

gfx.flow(g('fig_division'), '手を動かすのはMuse、仕上げはClaude、決めるのはあなた', [
    ('Muse', '調べる・集める・下書き・画像・入力', '夜のうちに、決まった時刻に'),
    ('Claude', '文章と構成を仕上げる・ルールを確認', '誇大表現とPR表記をチェック'),
    ('あなた', '確認して承認タップ・送信', '公開・送信・購入の最後のボタン'),
], sub='この記事の全体像。7つの運用すべてがこの形で回ります。')

gfx.grid(g('fig_7ops'), '筆者が実際に回している7つの運用', [
    ('Threads', 'Threads運用', '毎日の下書き・画像・承認カード。人は承認タップだけ', gfx.BLUE),
    ('営業', 'B2B営業', '見込み客探しから提案書スレッドの原稿まで、その日のうちに', gfx.CORAL),
    ('ココナラ', 'ココナラ', '毎朝9時の案件巡回、提案文、出品文、価格調査', gfx.GREEN),
    ('アフィ', 'アフィリエイト', 'A8の案件調査、比較ページ、リンク管理、投稿への組み込み', gfx.BLUE),
    ('調査', '調査・企画', '数字付きの市場調査をランキングページの形に', gfx.CORAL),
    ('ジョブ', '定期実行', '毎日の投稿・チェック・リマインドをジョブ化', gfx.GREEN),
    ('操作', 'ブラウザ操作', 'サイトでの確認、フォーム入力、下書き保存', gfx.NAVY),
    ('特典', f'指示文{N}本', 'すべての運用で、Muse用とClaude用をペアで収録', gfx.CORAL),
], sub='有料部分で、それぞれの手順と指示文をすべて公開しています。')

gfx.grid(g('fig_bonus'), '買うと手に入るもの', [
    ('特典1', f'指示文{N}本', 'Muse用とClaude用のペア。書き換えるだけで使える', gfx.CORAL),
    ('特典2', '初期設定の手順', 'Muse・Claudeの登録、連携、学習設定、承認設定', gfx.BLUE),
    ('特典3', '定期ジョブの作り方', '頼み方の型、確認のしかた、止め方', gfx.GREEN),
    ('特典4', '7運用の分担表', '誰が何をやるか一目で分かる1枚', gfx.NAVY),
    ('特典5', '1日の運用スケジュール', '夜に準備、朝10分の承認で回す時間割', gfx.BLUE),
    ('特典6', '公開前チェックリスト', 'PR表記・AIラベル・アカウント停止の予防', gfx.GREEN),
    ('特典7', '失敗と対策集', '承認切れ、二重投稿、誤報告の防ぎ方', gfx.CORAL),
    ('特典8', 'ダウンロード用ファイル', '指示文・分担表・チェックリストをまとめたZIP', gfx.NAVY),
], sub='全部、コピーしてそのまま使える形で入っています。')

gfx.table(g('tbl_division'), '7つの運用の分担表', ['運用', 'Muse', 'Claude', 'あなた'], DIVISION,
          [210, 400, 330, 228], sub='保存して手元に置いてください。迷ったらこの表に戻ります。',
          colors={'Muse': gfx.BLUE, 'Claude': gfx.CORAL, 'あなた': gfx.GREEN}, fs=22)
gfx.timeline(g('fig_schedule'), '1日の運用スケジュール（例）', SCHEDULE, sub='あなたが手を動かすのは、朝と昼休みだけ。')
gfx.checklist(g('fig_checklist'), f'公開前チェックリスト（{NCHECK}項目）', CHECKLIST, sub='投稿・記事・提案を出す前に、毎回これだけ見る。')
gfx.table(g('tbl_can'), '日本のMuseで今できること・できないこと（2026年12月時点）', ['機能', '状況', 'この記事での扱い'], [
    ['Instagram・Threadsへの投稿', 'できる（1件ずつ承認が必要）', '下書き→朝に承認、の流れで組む'],
    ['承認をまとめて済ませる', '実機検証で、できなかったという報告', '1件ずつ承認する前提'],
    ['承認カードの有効時間', '約1時間で切れるという報告', '起床時刻に合わせて知らせる'],
    ['Xへの投稿', '下書きまで（報告）', 'Xは自分で投稿'],
    ['Gmail・カレンダー連携', 'できる', '営業の予定管理に使う'],
    ['投稿ごとの保存数・シェア数', '取れない（報告）', 'アプリの画面からClaudeで分析'],
    ['メルカリ連携・専用メールアドレス', '日本ではまだ（発表時点）', '使わない'],
], [380, 400, 388], sub='公式発表と、実機で検証した記事をもとにまとめています。仕様は変わることがあります。', fs=22)

op0 = OPS[0]
gfx.prompt_card(g('fig_sample'), '無料公開：Threads運用の指示文ペア', [
    ('Muse', op0['muse_prompts'][1][0], op0['muse_prompts'][1][1]),
    ('Claude', op0['claude_prompts'][0][0], op0['claude_prompts'][0][1]),
])
for i, op in enumerate(OPS):
    gfx.flow(g(f'flow_{i+1}'), f'運用{i+1}　{op["name"]}の流れ', op['flow'], sub=op['catch'])

gfx.grid(g('fig_code'), 'Museをまだ使っていない人へ', [
    ('紹介コード', CODE, '参加後48時間以内に［設定］で入力', gfx.CORAL),
    ('特典', '10億トークン', 'あなたと筆者の両方に付与されます', gfx.BLUE),
], sub='紹介コードです。使うと筆者にも同じトークンが付与されます。', card_h=170)

# ---------- downloadable zip ----------
def md_prompts():
    out = [f'# Muse×Claude 指示文{N}本\n', '【　】の部分を自分の内容に書き換えて使ってください。\n']
    n = 0
    for i, op in enumerate(OPS):
        out.append(f'\n## 運用{i+1}　{op["name"]}\n')
        for who, lst in (('Muse', op['muse_prompts']), ('Claude', op['claude_prompts'])):
            for t, p in lst:
                n += 1; out.append(f'\n### {n:02d}．［{who}］{t}\n\n{p}\n')
    out.append('\n## 共通\n')
    for who, t, p in COMMON_PROMPTS:
        n += 1; out.append(f'\n### {n:02d}．［{who}］{t}\n\n{p}\n')
    assert n == N
    return ''.join(out)

def md_division():
    s = '# 7つの運用の分担表\n\n| 運用 | Muse | Claude | あなた |\n|---|---|---|---|\n'
    return s + ''.join(f'| {" | ".join(r)} |\n' for r in DIVISION)

def md_check():
    s = '# 公開前チェックリスト\n'
    for gname, items in CHECKLIST:
        s += f'\n## {gname}\n' + ''.join(f'- [ ] {it}\n' for it in items)
    return s

def md_schedule():
    return '# 1日の運用スケジュール（例）\n\n| 時刻 | 担当 | やること |\n|---|---|---|\n' + ''.join(f'| {a} | {b} | {c} |\n' for a, b, c in SCHEDULE)

ZIP = f'{K}/配布用_MuseClaude副業術.zip'
with zipfile.ZipFile(ZIP, 'w', zipfile.ZIP_DEFLATED) as z:
    z.writestr('01_指示文集.md', md_prompts())
    z.writestr('02_分担表.md', md_division())
    z.writestr('03_公開前チェックリスト.md', md_check())
    z.writestr('04_1日の運用スケジュール.md', md_schedule())
    for f in ('tbl_division', 'fig_schedule', 'fig_checklist', 'fig_division'):
        z.write(g(f), f'画像/{f}.png')
    z.writestr('はじめにお読みください.txt', '購入ありがとうございます。\n01_指示文集.md をメモアプリやClaudeのプロジェクトに入れて使ってください。\n内容はnoteの記事本文と同じです。仕様の変更があれば記事を更新します。\n')

