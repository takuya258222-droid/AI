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
TITLE = f'AI副業、指示出しで止まってない？ Muse×Claude分担術｜コピペ指示文{N}本＋設定手順・分担表'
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


# ---------- v2：レビュー反映分 ----------
import re
PROMPTS = []  # (no, op_name, who, title, text)
for op in OPS:
    for who, lst in (('Muse', op['muse_prompts']), ('Claude', op['claude_prompts'])):
        for t, pr in lst:
            PROMPTS.append((len(PROMPTS) + 1, op['name'], who, t, pr))
for who, t, pr in COMMON_PROMPTS:
    PROMPTS.append((len(PROMPTS) + 1, '共通', who, t, pr))
assert len(PROMPTS) == N
NO = {(t, w): no for no, _, w, t, _ in PROMPTS}

def fields(text):
    out = []
    for m in re.findall(r'【([^】]+)】', text):
        if m not in out: out.append(m)
    return out

DISCLOSE = ('**【PR・開示】**この記事には、筆者のMuse紹介コードが入っています。コードが使われると、筆者にもMuseのトークンが付与されます。'
            'また、本記事はMeta社（Muse）・Anthropic社（Claude）の公式情報ではなく、筆者個人の解説です。')
REFUND = '返金は「可」に設定しています。条件は**購入後24時間以内の申請**で、**noteの審査**があります（noteの返金制度によります）。'

# 入力→出力の実例（Claudeで実際に出した出力）
EX1_IN = 'AIを使えば誰でも簡単に転職活動が終わります！職務経歴書もAIに書かせれば一発で書類通過。今すぐ始めないと損です。'
EX1_OUT = ('【直した下書き】\n職務経歴書、白紙から書こうとして止まっていませんか？\nAIに「これまでの仕事を3つ、箇条書きで」と話すだけで、たたき台はできます。\n大事なのは最後に、数字と自分の言葉を足すこと。\nあなたは、どこで手が止まりますか？\n\n'
           '【直した理由】\n・「誰でも簡単に」「一発で書類通過」は根拠のない言い切りなので削除\n・「今すぐ始めないと損」は不安をあおる表現なので削除\n・1行目を問いかけにして、読む理由を作った\n・最後に質問を置いて、返信しやすくした')
EX2_IN = 'この転職サービスを使えば年収が必ず上がります。私も100万円アップしました！登録はプロフのリンクから。（アフィリエイトリンクあり）'
EX2_OUT = ('①断定的な表現：「必ず上がります」→「年収アップを目指す人向けのサービスです」\n'
           '②根拠のない数字：「100万円アップしました」→ 事実でなければ削除。事実なら時期と条件を添える\n'
           '③PR表記：アフィリエイトリンクがあるのに表記がない → 1行目に「PR」\n'
           '④丸写し：該当なし\n⑤個人情報：該当なし\n\n'
           '【直した案】\nPR｜年収アップを目指す人向けの転職サービスです。合う人・合わない人を整理しました。登録はプロフィールのリンクから。')
gfx.prompt_card(g('ex_1'), '実例1：No.04「下書きの仕上げ」をClaudeに送った結果', [
    ('あなた', '入力（直したい下書き）', EX1_IN), ('Claude', '出力', EX1_OUT)])
gfx.prompt_card(g('ex_2'), '実例2：No.38「公開前の最終チェック」をClaudeに送った結果', [
    ('あなた', '入力（公開前の投稿）', EX2_IN), ('Claude', '出力', EX2_OUT)])

gfx.checklist(g('fig_30sec'), '30秒 購入前チェック', [
    ('3つ以上当てはまれば、この記事は役に立ちます', [
        'Museをスマホに入れている、または入れるつもりだ',
        'Claude（無料でも可）を使える、または使ってみたい',
        'Threads・営業・ココナラ・アフィリエイトのどれかを、少ない時間で回したい',
        '指示の出し方が分からず、AIに何を頼めばいいか止まっている',
        '最後の確認と送信は、自分でやるつもりだ',
    ]),
    ('1つでも当てはまるなら、買わないでください', [
        'ボタン1つで、勝手にお金が入る仕組みがほしい',
        '収入の保証がほしい',
    ]),
], sub='買ってから「思っていたのと違う」をなくすために。')

gfx.table(g('tbl_price'), '980円の中身（初版価格）', ['中身', '量', 'メモ'], [
    ['コピペ指示文', f'{N}本', '1本あたり約25円（980円÷40本）'],
    ['指示文ごとの入力欄・出力の形・NG例', f'{N}本分', '何を書き換え、何が返ってくるか'],
    ['初期設定・定期ジョブの手順', '2章', 'MuseとClaudeの両方'],
    ['7つの運用の手順と流れ図', '7章', 'Threads・営業・ココナラ・アフィほか'],
    ['分担表・1日のスケジュール', '各1枚', '保存して手元に'],
    ['公開前チェックリスト', f'{NCHECK}項目', 'PR表記・AIラベル・アカウント保護'],
    ['代行の見積文例・失敗と対策集', '各1式', 'そのまま使える文面'],
    ['ダウンロード用ZIP', '1つ', '指示文・表・図解をまとめたもの'],
], [480, 200, 488], sub='980円は初版価格です。指示文や運用を追加したときに価格を見直します。', fs=22)

gfx.flow(g('fig_quick'), '最初の10分クイックスタート', [
    ('あなた', '0〜2分：ZIPを保存し、Museを開く', '未登録なら、ここで登録と紹介コードの入力'),
    ('あなた', '2〜5分：Museの設定を3つ確認', '学習の設定・承認は毎回確認・アカウントの分け方'),
    ('Claude', '5〜7分：プロジェクトを作り、指示を貼る', '第1章の「仕上げ担当」の文章をそのまま'),
    ('Muse', '7〜10分：No.02をMuseに送る', '返ってきた下書きを、No.04でClaudeに仕上げてもらう'),
], sub='ここまでやれば、今日から1本目の投稿が作れます。')

gfx.grid(g('fig_code_s'), 'Museをこれから始める人へ', [
    ('紹介コード', CODE, '参加後48時間以内に［設定］で入力', gfx.CORAL),
    ('特典', '10億トークン', 'あなたと筆者の両方に付与（紹介コードのため）', gfx.BLUE),
], card_h=170)

for n, src, cap in [('ph_night', 'pexels_night.jpg', '夜の作業はMuseに任せて、あなたは休む。写真：Pexels'), ('ph_sns', 'pexels_sns.jpg', 'SNSの発信は、紹介コードの案内が中心。写真：Pexels')]:
    gfx.illust(g(n), f'{IMG}/{src}', cap, h=820)

# ---------- ZIP（指示文に用途・入力欄・出力の形・NG例を付けて作り直す）----------
def md_prompts2():
    out = [f'# Muse×Claude コピペ指示文{N}本\n', '【　】の部分（入力欄）を自分の内容に書き換えて使ってください。\n', '\n## 用途別インデックス\n']
    for u in USES:
        out.append(f'\n- **{u}**：' + '、'.join(f'No.{no:02d} {t}' for no, _, w, t, _ in PROMPTS if META[no][0] == u) + '\n')
    cur = None
    for no, opn, who, t, pr in PROMPTS:
        if opn != cur:
            out.append(f'\n## {opn}\n'); cur = opn
        use, shape, ng = META[no]
        f = fields(pr)
        out.append(f'\n### No.{no:02d}［{who}］{t}\n\n- 用途：{use}\n- 入力欄：{"、".join("【"+x+"】" for x in f) if f else "なし（そのまま送れます）"}\n\n```\n{pr}\n```\n\n- 出力の形：{shape}\n- NG例：{ng}\n')
    return ''.join(out)

QUOTE_TEMPLATE = ('【お見積り】Threads運用サポート（月額）\n'
                  '・内容：投稿の企画と下書き（月【本数】本）、画像の作成、月1回の振り返りレポート\n'
                  '・やらないこと：お客様アカウントへのログイン・代理投稿（投稿はお客様が承認・公開します）\n'
                  '・進め方：毎週【曜日】に翌週分の下書きをお送りし、修正は【回数】回まで\n'
                  '・料金：月【金額】円（初月は【条件】）\n'
                  '・ご用意いただくもの：発信のテーマ、NGワード、過去に反応が良かった投稿\n'
                  '・注意：AIを使って下書きを作ります。最終確認はお客様にお願いしています')

with zipfile.ZipFile(ZIP, 'w', zipfile.ZIP_DEFLATED) as z:
    z.writestr('01_指示文集（用途・入力欄・出力の形・NG例つき）.md', md_prompts2())
    z.writestr('02_分担表.md', md_division())
    z.writestr('03_公開前チェックリスト.md', md_check())
    z.writestr('04_1日の運用スケジュール.md', md_schedule())
    z.writestr('05_代行の見積文例.txt', QUOTE_TEMPLATE)
    for f in ('tbl_division', 'fig_schedule', 'fig_checklist', 'fig_division', 'fig_quick'):
        z.write(g(f), f'画像/{f}.png')
    z.writestr('はじめにお読みください.txt', '購入ありがとうございます。\nまずは記事の「最初の10分クイックスタート」から始めてください。\n01_指示文集 をメモアプリやClaudeのプロジェクトに入れて使います。\n仕様の変更があれば記事を更新します。\n')

# ---------- article ----------
B = []
def p(t): B.append({'t': 'p', 'text': t})
def h2(t): B.append({'t': 'h2', 'text': t})
def h3(t): B.append({'t': 'h3', 'text': t})
def ul(items): B.append({'t': 'ul', 'items': items})
def ol(items): B.append({'t': 'ol', 'items': items})
def img(path, alt): B.append({'t': 'img', 'path': path, 'alt': alt})
def code(t): B.append({'t': 'code', 'text': t})

def prompt_block(t, who, pr):
    no = NO[(t, who)]; use, shape, ng = META[no]; f = fields(pr)
    p(f'**No.{no:02d}［{who}］{t}**\n用途：{use}　／　入力欄：' + ('、'.join('【' + x + '】' for x in f) if f else 'なし（そのまま送れます）'))
    code(pr)
    p(f'**出力の形：**{shape}\n**NG例：**{ng}')

# ===== 無料部分 =====
p('AI副業、指示出しで止まっていませんか？　Museを入れたのに、何を頼めばいいか分からない。その答えは「Museに手を、Claudeに頭を」です。この記事では、筆者が実際に回している7つの副業運用を、コピペで使える指示文' + f'{N}本、初期設定の手順、分担表、チェックリストまで、まるごと公開します。')
p(DISCLOSE)
img(g('fig_30sec'), '30秒 購入前チェック')
img(g('il_hero'), '夜にMuseが作業するイメージ')

h2('Museを入れて、こうなっていませんか？')
ul(['とりあえず話しかけたけど、ChatGPTと何が違うのか分からない',
    '「副業に使える」と聞くけど、具体的に何をさせればいいのか分からない',
    'Claudeも使っているが、MuseとClaudeのどっちに何を頼めばいいのか迷う',
    '自動投稿させたら、承認待ちのまま止まっていた'])
p('原因はたいてい、**Museに全部やらせようとしているか、何も任せていないか**のどちらかです。')

h2('答え：Museは手を動かす担当、Claudeは仕上げ担当')
img(g('fig_division'), 'Muse・Claude・あなたの分担')
p('Museは、あなたのアカウントでブラウザを動かし、調べ、集め、下書きと画像を作り、決まった時刻に動き続けます。**手を動かす作業はMuseの得意分野**です。')
p('Claudeは、文章と構成を仕上げるのが得意です。Museが集めた材料を、読まれる投稿、通る提案文、売れる出品文、信頼される比較ページに変えます。誇大表現やPR表記の漏れのチェックも任せられます。')
p('そしてあなたは、**承認タップと最後の送信ボタン**だけ。これが一番強い分担です。')

h2('なぜ今、MuseとClaudeの分担なのか')
p('Museは2026年9月8日に米国で、10月23日に日本で始まりました。日本ではまだ始まって2か月ほどです。')
img(g('ph_sns'), 'SNSのイメージ')
ul(['note・Threads・Instagramを調べると、Museの発信は入門解説と紹介コードの案内が中心でした',
    '日本語のThreadsは小さなアカウントが多く、多くが紹介コードへの誘導です',
    'Instagramは紹介やPRのリールが中心で、実際の運用手順まで見せているものはほとんど見つかりませんでした',
    '**MuseとClaudeを分担させて副業を回す手順を、指示文ごと公開した日本語の記事は、調べた範囲ではほぼ見つかりませんでした**'])
p('だからこの記事は、紹介ではなく「そのまま真似できる手順」に振り切りました。')

h2('Museで副業：筆者が実際に回している7つの運用')
img(g('fig_7ops'), '7つの運用の一覧')
p('どれも、Museが手を動かし、Claudeが仕上げ、筆者が承認する形で回しています。有料部分では、7つすべての手順と指示文を公開しています。')

h2('買うと手に入るもの')
img(g('fig_bonus'), '特典の一覧')
img(g('tbl_price'), '980円の中身')
p('980円は**初版価格**です。指示文や運用を追加したときに、価格を見直します。')

h2('入力→出力の実例を2つ見せます')
p('指示文の質を、実際の出力で確かめてください。どちらも有料部分の指示文を、そのままClaudeに送った結果です。')
img(g('ex_1'), '実例1 下書きの仕上げ')
img(g('ex_2'), '実例2 公開前の最終チェック')
p('Museで集めた材料を、Claudeでこう仕上げる。これを7つの運用すべてで、同じ形で用意しています。')

h2(f'指示文{N}本の全タイトル（用途別）')
p('有料部分に入っている指示文の、全タイトルです。どれも「入力欄（書き換える場所）」「出力の形」「NG例」つきで収録しています。')
for u in USES:
    items = [f'No.{no:02d}［{w}］{t}' for no, _, w, t, _ in PROMPTS if META[no][0] == u]
    p(f'**{u}（{len(items)}本）**'); ul(items)

h2('他のMuse記事との違い')
ul(['**入門解説ではありません。**登録方法の説明だけで終わらず、副業の7つの運用を手順ごと公開しています',
    '**MuseとClaudeをペアで使います。**Muse単体のプロンプト集はありますが、Claudeとの受け渡しまで書いたものはほとんどありません',
    '**承認の流れから逆算しています。**投稿は1件ずつ承認が必要、承認カードは切れることがある、Xへは下書きまで。全部を前提にした手順です',
    '**規約への対応まで入っています。**PRは本文1行目、Instagramのタイアップ投稿ラベル、AIラベル、スパム扱いの回避。運用が止まらないように',
    '**代行で受けるときの見積文例つき。**SNS運用を仕事として受ける人のために、そのまま使える文面を入れました'])
img(g('tbl_can'), '日本のMuseでできること・できないこと')

h2('よくある質問')
p('**Museの有料プランに入っていないと使えませんか？**\n無料でも始められます。トークンの上限に達したら、有料プランを検討してください。')
p('**スマホだけでできますか？**\nMuseはスマホアプリで動きます。Claudeにもスマホアプリがあります。指示文のコピーと貼り付けは、スマホだけでできます。')
p('**仕様が変わったら？**\nMuseの仕様が変わって手順が合わなくなったら、記事を更新します。')
p('**返金はできますか？**\n' + REFUND)

h2('購入後15分でやること')
ol(['ZIPを保存する（1分）',
    'Museの設定を3つ確認する：学習の設定、承認は毎回確認、アカウントの分け方（5分）',
    'Claudeでプロジェクトを作り、「仕上げ担当」の指示を貼る（5分）',
    'MuseにNo.02を送り、返ってきた下書きをClaudeのNo.04で仕上げる（4分）'])
p('15分後には、1本目の投稿の下書きが手元にあります。')

p(f'**Museをこれから始める人へ：**紹介コード **{CODE}**（[{JOIN}]({JOIN})）。参加後48時間以内に［設定］で入力すると、あなたと筆者の両方に10億トークンが付与されます（紹介コードのため、筆者にも付与される仕組みです）。使わなくても、記事の内容はすべて使えます。')

h2('購入の前に：向いていない人と、お約束できないこと')
p('**向いていない人：**ボタン1つで勝手にお金が入る仕組みを探している人。Museは、最後の承認をあなたがする設計です。この記事は、その前提で最大限ラクに回す方法を書いています。')
p('**収入の保証ではありません。**この記事は、作業の分担と指示の出し方を手順にしたものです。収入や成果を約束するものではありません。')
p('価格は**980円（初版価格）**です。' + REFUND)
p(f'ここから先は有料部分です。最初の10分クイックスタート、7つの運用の手順と指示文{N}本の全文（入力欄・出力の形・NG例つき）、初期設定の手順、定期ジョブの作り方、分担表、1日のスケジュール、チェックリスト、代行の見積文例、失敗と対策集、ダウンロード用ZIPが入っています。')
B.append({'t': 'paywall'})

# ===== 有料部分 =====
B.append({'t': 'file', 'path': ZIP})
h2('最初の10分クイックスタート')
img(g('fig_quick'), '最初の10分クイックスタート')
ol(['**0〜2分：**上のZIPを保存し、Museを開く。まだ登録していなければ、ここで登録して紹介コードを入れる（第1章）',
    '**2〜5分：**Museの設定を3つ確認する（第1章の1-2）',
    '**5〜7分：**Claudeでプロジェクトを作り、「仕上げ担当」の指示を貼る（第1章の1-4）',
    '**7〜10分：**MuseにNo.02を送り、返ってきた下書きをClaudeのNo.04で仕上げる（第3章）'])
p('ここまでで、今日の1本目が作れます。あとは下の使い方の順に、運用を1つずつ増やしてください。')

h2('この記事の使い方')
p('上のZIPに、指示文（用途・入力欄・出力の形・NG例つき）、分担表、チェックリスト、図解、代行の見積文例をまとめています。スマホなら、記事の指示文を長押しでコピーしてください。')
ol(['第1章の初期設定を済ませる（30分ほど）',
    '第2章で定期ジョブの作り方を覚える',
    '第3章〜第9章から、やりたい運用を1つ選んで始める',
    '慣れたら運用を増やし、第10章のスケジュールで1日を組む',
    '出す前は毎回、第11章のチェックリストを見る'])
p('最初から7つ全部をやる必要はありません。**まずは運用1（Threads）か運用4（アフィリエイト）から**がおすすめです。')

h2('第1章　初期設定：MuseとClaudeを使える状態にする')
img(g('il_setup'), '初期設定のイメージ')
h3('1-1　Museを始める')
ol(['App Store・Google Playで「Muse」をインストールする（パソコンなら muse.ai）',
    '電話番号かメールアドレス、またはFacebook・Instagramのアカウントで登録する',
    f'参加（登録）後48時間以内に、［設定］から紹介コードを入力する（紹介コード：{CODE}。あなたと筆者の両方に10億トークン）',
    '名前や呼び方、話し方の好みを聞かれたら答える（あとで変えられます）'])
p('**10億トークンの目安：**文字数に直すと文庫本およそ1万冊分（1冊約10万字、日本語はおおむね1文字＝1トークン前後で計算）。ただしMuseはブラウザ操作や調べものでトークンを多く使うので、有料プラン「Power」の週の上限（報道では5億トークン）の約2週間分と考えてください。')
p('画面の表記は、アップデートで変わることがあります。見つからないときは、Museに「〇〇の設定はどこ？」と聞くと教えてくれます。')
img(g('il_avatar'), 'Museのアバター')
h3('1-2　最初に必ず見る3つの設定')
ul(['**AIの学習に使う設定：**会話をAIの学習に使うかどうかを選べます。副業で使うなら、内容を確認して自分で決めてください',
    '**承認の設定：**投稿・メール送信・購入の前に確認する設定。最初は「毎回確認」のままにしておきます',
    '**アカウントの分け方：**Facebook・Instagram・Threadsは、同じアカウントセンターにあると自動でつながります。仕事用と私用を分けたい人は、アカウントセンターを分けておきます'])
h3('1-3　アカウントを連携する')
ol(['Museの［設定］→ 連携（コネクタ）を開く',
    '使うものを選ぶ：Instagram、Gmail、Googleカレンダーなど',
    '表示される画面でログインし、許可する範囲を確認する',
    'Museに「連携できているか確認して」と送り、つながっているか確かめる'])
p('**つなぐのは自分のアカウントだけ**にしてください。お客さんのInstagramやメールを自分のMuseにつなぐのは、規約と個人情報の面で避けます。')
h3('1-4　Claudeを準備する')
ol(['claude.ai またはスマホアプリで登録する',
    '「プロジェクト」を作る（例：「副業の仕上げ」）。パソコンやブラウザなら左のメニューにあります',
    'プロジェクトの指示欄に、下の文章を貼る',
    'ZIPの「01_指示文集」をプロジェクトのファイルに追加する'])
code('あなたは私の副業の「仕上げ担当」です。私が貼る材料は、別のAI（Muse）が調べたものです。\n・事実と未確認を分けたまま扱い、数字を足さないでください\n・「必ず」「誰でも」「稼げる」などの断定は使わないでください\n・宣伝を含む文章には、1行目に「PR」と入れる案を出してください\n・最後に、直した点を箇条書きで教えてください')
p('Claudeにも、会話を学習に使うかどうかの設定があります（設定 → プライバシー）。こちらも自分で確認してください。')

h2('第2章　定期ジョブの作り方とプロンプトの入れ方')
img(g('il_jobs'), '定期ジョブ設定のイメージ')
h3('2-1　指示文の入れ方')
ol(['この記事かZIPから、使う指示文をコピーする',
    '入力欄（【　】の部分）を、自分の内容に書き換える（例：【ジャンル】→ 転職・キャリア）',
    'Museのチャット欄に貼って送る',
    '結果を「出力の形」と見比べ、必要なら「もっと短く」「表にして」など続けて頼む'])
h3('2-2　定期ジョブの作り方')
p('Museには、日本語で「毎日〇時に、〇〇して」と頼むと、決まった時刻に動く作業として登録できます。ジョブの指示文には、次の4つを必ず入れてください。')
ul(['**いつ：**毎日21:00、毎週月曜9:00 など',
    '**何を：**下書きを1本作る、案件を5件選ぶ など',
    '**どこまで：**下書きまで／承認されたら投稿 など',
    '**失敗したら：**知らせる、翌日に回す など'])
code('毎日21:00に、【ジャンル】の投稿下書きを1本と、文字だけの画像を1枚作ってください。投稿はせず、翌朝7:30に承認カードを出してください。承認されなかったら、昼に一度だけ知らせてください。')
h3('2-3　登録できたかの確かめ方と止め方')
ul(['Museに「今頼んでいる定期の作業を一覧にして」と送る（No.28）',
    '止めたいときは「〇〇のジョブを止めて」と送る',
    '最初の3日は、ジョブが動いたか毎朝確認する'])
p('**承認フローの設計がすべて：**投稿・送信・購入は、承認待ちで止まります。承認カードは約1時間で切れることがあると報告されているので、**知らせる時刻は自分が確実にスマホを見る時刻**にしてください。')

ILL = {'avatar_posting.jpg': 'il_threads', 'avatar_sales.jpg': 'il_sales', 'avatar_proposal.jpg': 'il_proposal', 'avatar_research.jpg': 'il_research'}
for i, op in enumerate(OPS):
    h2(f'第{i+3}章　運用{i+1}：{op["name"]}')
    if op['img']:
        img(g(ILL[op['img']]), op['name'])
    elif op['key'] == 'jobs':
        img(g('ph_night'), '夜間作業のイメージ')
    p(f'**{op["catch"]}**')
    img(g(f'flow_{i+1}'), f'{op["name"]}の流れ')
    ul([f'**Muse：**{op["muse"]}', f'**Claude：**{op["claude"]}', f'**あなた：**{op["you"]}'])
    h3('Museに送る指示文')
    for t, pr in op['muse_prompts']: prompt_block(t, 'Muse', pr)
    h3('Claudeに送る指示文')
    for t, pr in op['claude_prompts']: prompt_block(t, 'Claude', pr)
    if op['key'] == 'coconala':
        h3('代行で受けるときの見積文例')
        p('Threadsなどの運用を「代行」として受けるときの見積文例です。ココナラのSNS運用代行の出品は、月2万〜6万円程度の価格帯が多く見られました（2026年12月、筆者側の調査）。金額は自分の作業量に合わせて決めてください。')
        code(QUOTE_TEMPLATE)
        p('**ポイント：**お客さんのアカウントに自分のMuseからログインして投稿するのではなく、**下書きを納品し、投稿はお客さんが承認する**形にしています。規約と個人情報の面で一番安全な受け方です。')
    h3('ここだけは守る')
    ul(op['check'])

h2('第10章　1日の運用スケジュール')
img(g('fig_schedule'), '1日の運用スケジュール')
p('夜にMuseが準備し、朝にあなたが承認する。これが基本の形です。最初は運用1つから始めて、慣れたら時間割に足していってください。')
img(g('tbl_division'), '7つの運用の分担表')

h2('第11章　公開前チェックリスト')
img(g('fig_checklist'), '公開前チェックリスト')
p('**なぜ必要か：**アフィリエイトや宣伝の投稿は、2023年10月からステマ規制の対象です。PRの表記は本文の1行目など分かりやすい位置に入れ、リプライ欄だけにしないでください。Instagramで報酬のある紹介をするときはタイアップ投稿ラベルを付けます。さらに2026年12月2日から、写実的なAI画像・動画・音声にはAIラベルが必要とされています。運用が止まらないように、毎回これだけは見てください。')

h2('第12章　共通の指示文：MuseとClaudeの受け渡し')
for who, t, pr in COMMON_PROMPTS: prompt_block(t, who, pr)

h2('第13章　よくある失敗と対策')
ul(['**承認カードが切れて投稿されない：**知らせる時刻を起床時刻に合わせる。切れたものは翌日のジョブに回す',
    '**まとめて承認できない：**1件ずつ承認する前提で、1日の投稿数を絞る',
    '**「投稿しました」と言われたのに出ていない／二重に出た：**Museの報告をうのみにせず、プロフィール画面で確認する。やり直す前に必ず確認',
    '**同じ誤字が何度も出る：**文章はClaudeで仕上げたものを渡し、Museには「この文章をそのまま使って」と頼む',
    '**画像だけで本文のない投稿が出た：**承認カードで本文があるかを必ず見る',
    '**営業の返信で反応がない：**件数を増やすより、相手の投稿に具体的に触れる文に変える（No.10を使う）'])

h2('最後に：Museをこれから始める人へ（紹介コード P5TK5D）')
p(DISCLOSE)
img(g('fig_code_s'), '紹介コード P5TK5D')
p(f'**紹介コード：{CODE}**\n登録はこちら：[{JOIN}]({JOIN})')
p('Museに参加（登録）してから**48時間以内**に、アプリの［設定］でこのコードを入力すると、**あなたと筆者の両方に10億トークン**が付与されます。使わなくても、この記事の内容はすべて使えます。')

h2('おわりに')
img(g('il_joy'), 'Museのアバター')
p('Museに手を、Claudeに頭を、そして最後の判断はあなたに。この分担ができると、副業の「準備」はほとんどAIが進めてくれます。まずは運用を1つ選んで、今夜からMuseにジョブを1本頼んでみてください。')
p('仕様が変わったら記事を更新します。質問はコメントでどうぞ。')

art = {'title': TITLE, 'price': 980, 'refundable': True,
       'hashtags': ['Muse', 'Claude', 'AI副業', '生成AI', 'AI活用', 'プロンプト', '副業'],
       'cover': f'{IMG}/cover.png', 'blocks': B}
for b in B:
    if b['t'] in ('img', 'file'):
        assert os.path.exists(b['path']), b['path']
assert sum(1 for b in B if b['t'] == 'paywall') == 1
json.dump(art, open(f'{OUT}/article.json', 'w'), ensure_ascii=False, indent=1)
pw = [i for i, b in enumerate(B) if b['t'] == 'paywall'][0]
chars = lambda bs: sum(len(b.get('text', '')) + sum(len(x) for x in b.get('items', [])) for b in bs)
from collections import Counter
print(TITLE, len(TITLE), 'prompts', N, 'checks', NCHECK)
print(Counter(b['t'] for b in B), 'free chars', chars(B[:pw]), 'paid chars', chars(B[pw:]))
