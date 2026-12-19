from PIL import Image, ImageDraw, ImageFont, ImageFilter
import sys
base='/home/user/AI/paid-drafts/muse-claude/images/'
W,H=1280,670
F='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
def font(s): return ImageFont.truetype(F,s,index=0)
# background gradient
bg=Image.new('RGB',(W,H))
px=bg.load()
for y in range(H):
  for x in range(W):
    t=x/W; u=y/H
    r=int(236+(250-236)*t); g=int(243+(240-243)*t); b=int(255-(8)*u)
    px[x,y]=(r,g,b)
d=ImageDraw.Draw(bg)
# mascot: white bg -> alpha
m=Image.open(base+'mascot_original.jpg').convert('RGBA')
data=m.getdata(); new=[]
for p in data:
  if p[0]>245 and p[1]>245 and p[2]>245: new.append((255,255,255,0))
  else: new.append(p)
m.putdata(new)
m=m.resize((600,600),Image.LANCZOS)
# soft circle behind mascot
circ=Image.new('RGBA',(W,H),(0,0,0,0)); cd=ImageDraw.Draw(circ)
cd.ellipse((720,60,1240,580),fill=(255,255,255,200))
bg.paste(circ,(0,0),circ)
bg.paste(m,(680,50),m)
navy=(18,38,92); blue=(37,99,235); orange=(234,88,12)
# chip
def chip(x,y,text,size,fill,fg):
  f=font(size); w=d.textlength(text,font=f)
  d.rounded_rectangle((x,y,x+w+36,y+size+22),radius=(size+22)//2,fill=fill)
  d.text((x+18,y+8),text,font=f,fill=fg)
  return w+36
chip(56,48,'980円 有料note｜2026年12月 日本で確認',26,navy,(255,255,255))
d.text((52,110),'Muse',font=font(112),fill=blue)
wm=d.textlength('Muse',font=font(112))
d.text((52+wm+14,128),'×',font=font(88),fill=orange)
d.text((52+wm+90,110),'Claude',font=font(112),fill=navy)
d.text((56,262),'副業の分担術',font=font(96),fill=navy)
d.rectangle((56,382,640,392),fill=(253,224,71))
rows=[('Muse','調べる・下書き・画像'),('Claude','文章と構成を仕上げる'),('あなた','確認して承認タップ')]
y=420
for who,what in rows:
  c={'Muse':blue,'Claude':orange,'あなた':(22,163,74)}[who]
  d.rounded_rectangle((56,y,196,y+56),radius=12,fill=c)
  f=font(28); tw=d.textlength(who,font=f)
  d.text((56+(140-tw)/2,y+9),who,font=f,fill=(255,255,255))
  d.text((214,y+8),what,font=font(32),fill=navy)
  y+=70
d.text((760,615),'Threads・アフィ・ココナラ・SEO',font=font(26),fill=navy)
bg.save(base+'thumb_v2.png')
print('ok')
