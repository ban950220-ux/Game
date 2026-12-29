import math,re,base64
from PIL import Image,ImageDraw,ImageChops
def hx(c): c=c.lstrip('#'); return tuple(int(c[i:i+2],16) for i in (0,2,4))
def mix(a,b,t): a,b=hx(a),hx(b); return '#%02x%02x%02x'%tuple(round(x+(y-x)*t) for x,y in zip(a,b))
lite=lambda c,t:mix(c,'#fff6e0',t); dark=lambda c,t:mix(c,'#3a1f52',t)
def ell(cx,cy,rx,ry):
    k=.5523; return (f"M{cx-rx},{cy} C{cx-rx},{cy-ry*k} {cx-rx*k},{cy-ry} {cx},{cy-ry} C{cx+rx*k},{cy-ry} {cx+rx},{cy-ry*k} {cx+rx},{cy} "
      f"C{cx+rx},{cy+ry*k} {cx+rx*k},{cy+ry} {cx},{cy+ry} C{cx-rx*k},{cy+ry} {cx-rx},{cy+ry*k} {cx-rx},{cy} Z")
def rr(x,y,w,h,r):
    q=r*.45; return (f"M{x+r},{y} L{x+w-r},{y} C{x+w-q},{y} {x+w},{y+q} {x+w},{y+r} L{x+w},{y+h-r} C{x+w},{y+h-q} {x+w-q},{y+h} {x+w-r},{y+h} "
      f"L{x+r},{y+h} C{x+q},{y+h} {x},{y+h-q} {x},{y+h-r} L{x},{y+r} C{x},{y+q} {x+q},{y} {x+r},{y} Z")
def pts(d):
    t=re.findall(r'[MLCZ]|-?\d*\.?\d+(?:e-?\d+)?',d); out=[];i=0;cmd=None;cur=None
    while i<len(t):
        if t[i] in 'MLCZ': cmd=t[i]; i+=1
        if cmd=='Z': continue
        n=6 if cmd=='C' else 2
        v=[float(x) for x in t[i:i+n]]; i+=n
        if cmd=='C':
            p0=cur
            for s in range(1,13):
                u=s/12;a=(1-u)**3;b=3*u*(1-u)**2;c=3*u*u*(1-u);e=u**3
                out.append((a*p0[0]+b*v[0]+c*v[2]+e*v[4],a*p0[1]+b*v[1]+c*v[3]+e*v[5]))
            cur=(v[4],v[5])
        else: cur=(v[0],v[1]); out.append(cur)
    return out
class Base:
    def __init__(s): s.m=[(1,0,0,1,0,0)]
    def push(s,x=0,y=0,k=1,r=0,fx=1):
        a,b,c,d,e,f=s.m[-1]; t=math.radians(r); A,B,C,D=k*fx*math.cos(t),k*fx*math.sin(t),-k*math.sin(t),k*math.cos(t)
        s.m.append((a*A+c*B,b*A+d*B,a*C+c*D,b*C+d*D,a*x+c*y+e,b*x+d*y+f))
    def pop(s): s.m.pop()
class Vec(Base):
    def __init__(s,st): super().__init__(); s.st=st; s.o=[]; s.defs=[]; s.n=0
    def g(s,x): s.o.append('<g transform="matrix(%s)">%s</g>'%(','.join('%.4f'%v for v in s.m[-1]),x))
    def shape(s,d,c,sw=5,flat=False,op=1):
        s.n+=1;i=f'{s.st}{s.n}'
        if s.st=='A':
            if flat: s.g(f'<path d="{d}" fill="{c}" opacity="{op}"/>'); return
            s.defs.append(f'<clipPath id="{i}"><path d="{d}"/></clipPath>')
            s.g(f'<path d="{d}" fill="{dark(c,.26)}"/><g clip-path="url(#{i})"><path d="{d}" fill="{c}" transform="translate(-4,-6)"/></g><path d="{d}" fill="none" stroke="#2c1d3a" stroke-width="{sw}" stroke-linejoin="round"/>')
        else:
            if flat: s.g(f'<path d="{d}" fill="{c}" opacity="{op}"/>'); return
            s.defs.append(f'<radialGradient id="{i}" cx=".38" cy=".26" r=".85"><stop offset="0" stop-color="{lite(c,.34)}"/><stop offset=".42" stop-color="{c}"/><stop offset=".82" stop-color="{dark(c,.34)}"/><stop offset="1" stop-color="{dark(c,.14)}"/></radialGradient>')
            s.g(f'<path d="{d}" fill="url(#{i})"/>')
    def line(s,d,c,w): s.g(f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>')
    def shadow(s,cx,cy,rx,ry):
        s.g(f'<path d="{ell(cx,cy,rx,ry)}" fill="#2c1236" opacity="{.28 if s.st=="A" else .42}" {"" if s.st=="A" else "filter=\'url(#soft)\'"}/>')
class Pix(Base):
    K=3
    def __init__(s,w,h): super().__init__(); s.im=Image.new('RGBA',(w//s.K,h//s.K),(0,0,0,0)); s.m=[(1/s.K,0,0,1/s.K,0,0)]
    def T(s,d):
        a,b,c,e,x,y=s.m[-1]; return [(a*p+c*q+x-.5,b*p+e*q+y-.5) for p,q in pts(d)]
    def mask(s,d): m=Image.new('L',s.im.size,0); ImageDraw.Draw(m).polygon(s.T(d),fill=255); return m
    def paint(s,m,c,op=1):
        if op<1: m=m.point(lambda v:int(v*op))
        l=Image.new('RGBA',s.im.size,hx(c)+(255,)); s.im.paste(l,(0,0),m) if op==1 else s.im.alpha_composite(Image.merge('RGBA',(*l.split()[:3],m)))
    def shape(s,d,c,sw=5,flat=False,op=1):
        m=s.mask(d)
        if flat: s.paint(m,c,op); return
        sh=lambda dx,dy: ImageChops.offset(m,dx,dy)
        o=m
        for dx,dy in((1,0),(-1,0),(0,1),(0,-1)): o=ImageChops.lighter(o,sh(dx,dy))
        s.paint(o,dark(c,.78)); s.paint(m,c)
        s.paint(ImageChops.subtract(m,sh(-2,-2)),dark(c,.3))
        hi=ImageChops.subtract(sh(1,1) and m,sh(1,1)); s.paint(hi,lite(c,.5))
    def line(s,d,c,w): ImageDraw.Draw(s.im).line(s.T(d),fill=hx(c)+(255,),width=1)
    def shadow(s,cx,cy,rx,ry): s.paint(s.mask(ell(cx,cy,rx,ry)),'#2c1236',.35)

INK='#2c1d3a'
def dog(r,flash=True):
    F,E,W='#e9a95b','#a8642f','#fff4e2'
    r.shadow(0,112,58,14)
    r.shape("M22,78 C62,76 84,52 72,26 C60,24 58,48 24,56 Z",F)
    r.shape(ell(0,74,40,38),F); r.shape(ell(0,82,23,25),W,flat=True)
    r.shape(ell(-22,106,17,11),W); r.shape(ell(22,106,17,11),W)
    r.shape(ell(0,0,68,58),F)
    r.shape("M-8,-55 C-10,-30 -12,-10 -30,8 C-42,34 -18,47 0,47 C18,47 42,34 30,8 C12,-10 10,-30 8,-55 Z",W,flat=True)
    for f in(1,-1):
        r.push(fx=f); r.shape("M-40,-42 C-78,-58 -100,-14 -88,24 C-82,42 -62,36 -58,14 C-56,-4 -50,-16 -34,-32 Z",E)
        r.shape(ell(-27,0,10,13),INK,flat=True); r.shape(ell(-46,20,9,6),'#ff8f86',flat=True,op=.6); r.pop()
        r.shape(ell(-27*f+3,-5,4,4.6),'#ffffff',flat=True)
    r.shape(ell(0,14,11,8),INK,flat=True); r.shape(ell(-3,11,4,2.2),'#ffffff',flat=True,op=.8)
    r.shape("M-8,31 C-9,45 9,45 8,31 Z",'#ff7f86',flat=True)
    r.line("M-17,26 C-14,34 -4,34 0,24 C4,34 14,34 17,26",INK,3.6)
    r.shape("M-40,48 C-20,64 20,64 40,48 L37,62 C16,78 -16,78 -37,62 Z",'#e5484d')
    r.shape("M-14,68 L-32,96 L2,90 Z",'#e5484d')
    r.shape(ell(-38,80,12,15),F)
    r.shape("M30,66 C44,62 62,70 80,78 C90,84 84,98 72,96 C56,94 40,94 30,88 Z",F)
    r.push(66,64,1.22,-52)
    r.shape(rr(-12,4,15,26,5),'#3b7dd8'); r.shape(rr(24,-9,36,17,5),'#ffd34d'); r.shape(rr(-20,-13,48,25,8),'#ff7a3d')
    r.shape(rr(56,-13,11,25,4),'#ff7a3d')
    for p in((-8,-4),(-8,3),(14,-4),(14,3)): r.shape(ell(*p,4.4,4.2),'#ffffff',flat=True)
    r.shape(rr(-8,-3.4,22,6.4,2),'#ffffff',flat=True); r.pop()
    r.shape(ell(79,82,12.5,11.5),F)
    if flash: r.shape("M124,-12 L129,-27 L136,-14 L151,-17 L142,-5 L152,7 L137,5 L131,18 L126,5 L112,4 L121,-5 Z",'#ffe45c',sw=4)
def owl(r):
    B='#6f6bd6'; r.shadow(0,72,44,11)
    r.shape(ell(-15,70,11,7),'#ffb03b'); r.shape(ell(15,70,11,7),'#ffb03b')
    r.shape(ell(0,18,46,52),B); r.shape(ell(0,34,29,33),'#e4e0ff',flat=True)
    for f in(1,-1):
        r.push(fx=f); r.shape("M-40,4 C-62,18 -58,50 -40,58 C-34,40 -32,20 -40,4 Z",dark(B,.12)); r.shape(ell(-18,0,18,18),'#fffaf0',flat=not isinstance(r,Vec)); r.shape(ell(-15,1,9,10.5),INK,flat=True); r.pop()
        r.shape(ell(-16*f+3,-3,3.4,3.8),'#ffffff',flat=True)
    r.shape("M-8,10 L8,10 L0,24 Z",'#ffb03b')
    r.shape("M-24,-24 L24,-24 L22,-42 L-22,-42 Z",'#33305c'); r.shape("M0,-64 L48,-46 L0,-28 L-48,-46 Z",'#433f78')
    r.line("M0,-46 L36,-40 L36,-20",'#ffd34d',4); r.shape(ell(36,-17,5,7),'#ffd34d',flat=True)
    r.shape("M-30,36 L0,42 L30,36 L30,60 L0,67 L-30,60 Z",'#38b6c9'); r.shape("M-25,33 C-14,31 -4,34 0,39 C4,34 14,31 25,33 L25,54 C14,52 4,55 0,60 C-4,55 -14,52 -25,54 Z",'#fffaf0',flat=True); r.line("M0,40 L0,59",'#b9a98e',2.4)
def vac(r):
    r.shadow(0,40,62,14)
    for f in(1,-1): r.push(fx=f); r.line("M-44,24 L-70,34 M-44,24 L-66,18 M-44,24 L-62,44",'#ffb03b',4); r.pop()
    r.shape("M-58,0 C-58,-44 58,-44 58,0 L58,14 C58,54 -58,54 -58,14 Z",'#9aa8bd'); r.shape(ell(0,-3,58,34),'#f3f6fb')
    r.shape(rr(-37,-20,74,34,16),'#26304f'); 
    for x in(-15,15): r.shape(ell(x,-4,6,8.5),'#63f0e0',flat=True)
    r.line("M-6,6 C-3,9.500 3,9.500 6,6",'#63f0e0',3)
    r.line("M34,-28 L42,-54",'#7685a0',4); r.shape(ell(43,-57,7,7),'#ff5d6c')
def ghost(r):
    B='#8fc6f2'; r.shadow(0,66,54,11)
    r.shape("M-60,50 C-66,-10 -52,-68 0,-68 C52,-68 66,-10 60,50 C52,40 44,62 31,52 C19,42 11,64 -2,54 C-14,44 -24,64 -35,52 C-45,42 -52,60 -60,50 Z",B)
    for x,y in((-38,22),(40,14),(-30,-40),(6,38),(36,-30)): r.shape(f"M{x},{y-9} L{x+7},{y} L{x},{y+9} L{x-7},{y} Z",'#fff3b8',flat=True)
    r.shape("M-44,-44 C-20,-74 22,-74 46,-42 C62,-60 76,-46 74,-26 C66,-34 58,-30 48,-32 C20,-50 -18,-50 -44,-34 Z",'#f0728f'); r.shape(ell(74,-22,10,10),'#fffaf0')
    for x in(-20,20): r.shape(ell(x,-8,13,13),'#fffaf0'); r.shape(ell(x,-3,6,7),INK,flat=True); r.shape(f"M{x-14},-9 C{x-13},-27 {x+13},-27 {x+14},-9 Z",dark(B,.2))
    r.shape(ell(0,20,10,12),'#5b2b55'); r.shape("M10,24 C16,34 14,42 9,42 C4,42 3,34 10,24 Z",'#e8fbff',flat=True)
def dust(r):
    P='#8d7f9f'; r.shadow(0,34,28,7); n=11; q=[]
    for i in range(n*2):
        a=math.pi*i/n; R=37 if i%2==0 else 26; q.append((R*math.sin(a),-R*math.cos(a)))
    d=''
    for i in range(0,n*2,2):
        a,b,c=q[i],q[i+1],q[(i+2)%(n*2)]
        d+=(f"M{a[0]:.2f},{a[1]:.2f} " if i==0 else '')+f"C{a[0]*.85+b[0]*.15:.2f},{a[1]*.85+b[1]*.15:.2f} {b[0]*.9:.2f},{b[1]*.9:.2f} {b[0]:.2f},{b[1]:.2f} C{b[0]*.95:.2f},{b[1]*.95:.2f} {c[0]*.8:.2f},{c[1]*.8:.2f} {c[0]:.2f},{c[1]:.2f} "
    r.shape(d+'Z',P)
    for f in(1,-1): r.shape(ell(-10*f,0,8,9),'#fffaf0',flat=True); r.shape(ell(-8*f,2,4,5),INK,flat=True); r.line(f"M{-19*f},-13 L{-4*f},-6",INK,4)
    r.line("M-7,16 L-3,13 L0,16 L3,13 L7,16",INK,3)
def cup(r):
    r.shadow(0,60,40,10)
    r.line("M12,-40 L40,-84 M22,-38 L54,-78",'#b5763c',6)
    for x,y,a in((-24,-36,17),(0,-42,19),(24,-36,17)): r.shape(ell(x,y,a,14),'#ffd86b')
    r.line("M-34,-34 C-28,-46 -18,-46 -14,-34 M-10,-40 C-4,-52 8,-52 12,-40",'#d99a2b',3)
    r.shape("M-44,-26 L44,-26 L33,58 L-33,58 Z",'#e5484d'); r.shape("M-41,-6 L41,-6 L36,32 L-36,32 Z",'#fff4e2',flat=True); r.shape(rr(-49,-34,98,15,7),'#fffaf0')
    for f in(1,-1): r.shape(ell(-16*f,4,7,8),INK,flat=True); r.shape(ell(-16*f+2,1,2.4,2.8),'#ffffff',flat=True); r.line(f"M{-28*f},-9 L{-8*f},-2",INK,5)
    r.shape("M-19,16 C-14,30 14,30 19,16 Z",'#5b1f38',flat=True); r.shape("M-13,16 L-7,23 L-1,16 Z",'#ffffff',flat=True); r.shape("M1,16 L7,23 L13,16 Z",'#ffffff',flat=True)
def bone(r,c='#fffaf0'):
    r.shape("M-13,-4 C-24,-14 -30,-2 -23,0 C-30,2 -24,14 -13,4 L13,4 C24,14 30,2 23,0 C30,-2 24,-14 13,-4 Z",c,sw=4)
def ice(r):
    r.shape("M0,-22 L10,0 L0,22 L-10,0 Z",'#9defff',sw=4)
W,H=420,800
def scene(r):
    v=isinstance(r,Vec); st=r.st if v else 'C'
    # floor
    woods=['#d9a56f','#d19a63','#deae7a']
    for i in range(7):
        x=i*60; c=woods[i%3]; r.shape(f"M{x},0 L{x+60},0 L{x+60},{H} L{x},{H} Z",c,flat=True)
    for i in range(8): r.line(f"M{i*60},0 L{i*60},{H}",'#b57f4c',3 if st=='A' else 2)
    for i,y in enumerate((150,420,270,520,90,380,240)): r.line(f"M{i*60},{y} L{i*60+60},{y}",'#b57f4c',3 if st=='A' else 2)
    rug=ell(210,300,185,150)
    r.shape(rug,'#7fb8a4',flat=(st=='B')); r.shape(ell(210,300,158,124),'#a5d3bf',flat=True); r.shape(ell(210,300,120,90),'#8cc4ae',flat=True)
    if st=='B': r.g(f'<path d="M0,0 L{W},0 L{W},{H} L0,{H} Z" fill="url(#lite)"/>')
    for x,y,k in((70,170,.9),(330,315,.8),(75,345,.75),(215,150,.8)): r.push(x,y,k); dust(r); r.pop()
    r.push(308,190,1.0); cup(r); r.pop()
    r.push(180,265,1.08); ghost(r); r.pop()
    # shots
    for x,y in((283,478),(262,410),(241,342)): r.push(x,y,.72,-107); bone(r); r.pop()
    for x,y,a in((92,470,8),(112,408,8),(76,400,4)): r.push(x,y,.8,a); ice(r); r.pop()
    # wall
    cols=['#f2b84b','#ef7f92','#5fb7c4','#f2b84b','#ef7f92']
    r.shadow(210,572,215,14)
    for i,c in enumerate(cols):
        x=-6+i*86.5; r.shape(rr(x,512,86,56,20),c); r.shape(ell(x+43,540,6,5),dark(c,.35),flat=True); r.line(f"M{x+18},{528} L{x+33},{536} M{x+68},{528} L{x+53},{536} M{x+18},{554} L{x+33},{544} M{x+68},{554} L{x+53},{544}",dark(c,.25),3)
    r.push(58,694,.8); owl(r); r.pop()
    r.push(366,746,.7); vac(r); r.pop()
    r.push(196,672,.98); dog(r); r.pop()
def panel(st):
    if st=='C':
        r=Pix(W,H); scene(r); r.im.save('pix.png'); b=base64.b64encode(open('pix.png','rb').read()).decode()
        return f'<img src="data:image/png;base64,{b}" style="width:{W}px;height:{r.im.height*3}px;image-rendering:pixelated;display:block">'
    r=Vec(st); scene(r)
    return f'<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}"><defs><filter id="soft" x="-50%" y="-100%" width="200%" height="300%"><feGaussianBlur stdDeviation="5"/></filter><radialGradient id="lite" cx=".5" cy=".35" r=".8"><stop offset="0" stop-color="#fff1cf" stop-opacity=".45"/><stop offset=".6" stop-color="#fff1cf" stop-opacity="0"/><stop offset="1" stop-color="#3a1f52" stop-opacity=".35"/></radialGradient>{"".join(r.defs)}</defs>{"".join(r.o)}</svg>'
jua=open('jua/package/index.css').read().replace('./files','jua/package/files')
hud='''<div class="hud"><span class="st">침실 1-6</span><span class="wv"><i></i><b>웨이브 6 / 10</b></span></div>
<span class="dmg" style="left:196px;top:176px">128</span><span class="dmg sm" style="left:46px;top:116px">64</span><span class="dmg cy" style="left:24px;top:292px">얼음!</span>
<div class="hp"><i></i><b>850 / 1000</b></div>'''
info=[('A','스티커풍','굵은 외곽선과 선명한 색'),('B','말랑 입체풍','외곽선 없이 장난감 같은 명암'),('C','도트풍','옛날 게임 같은 픽셀 그림')]
html=f'''<!doctype html><meta charset=utf-8><style>{jua}
@font-face{{font-family:Gal;src:url(GALPATH)}}
*{{box-sizing:border-box;margin:0}}body{{width:1420px;padding:36px 40px 40px;background:#2b2440;font-family:Jua;display:flex;gap:40px}}
.c{{width:{W}px}}h2{{font-weight:400;color:#fff;font-size:34px;line-height:1.2}}h2 em{{font-style:normal;color:#ffd34d;margin-right:10px}}p{{color:#cfc6e6;font-size:20px;margin:4px 0 16px}}
.s{{position:relative;height:{H-2}px;border-radius:26px;overflow:hidden}}
.hud{{position:absolute;inset:16px 16px auto;display:flex;gap:10px;align-items:center;color:#fff;font-size:19px}}.st{{background:#2c1d3a;padding:7px 14px;border-radius:12px}}
.wv,.hp{{position:relative;display:block;background:#2c1d3a;border-radius:12px;height:36px;flex:1;overflow:hidden}}.wv i,.hp i{{position:absolute;inset:4px auto 4px 4px;width:56%;background:#4fb0ff;border-radius:8px}}.wv b,.hp b{{position:relative;display:block;text-align:center;font-weight:400;line-height:36px;color:#fff}}
.hp{{position:absolute;left:110px;right:110px;top:580px;height:22px;border-radius:9px;font-size:14px}}.hp b{{line-height:22px}}.hp i{{width:83%;background:#ef5a5f;inset:3px auto 3px 3px;border-radius:6px}}
.dmg{{position:absolute;color:#ffe45c;font-size:34px;-webkit-text-stroke:6px #2c1d3a;paint-order:stroke fill}}.sm{{font-size:25px;color:#fff}}.cy{{font-size:25px;color:#9defff}}
.C .s *{{font-family:Gal;border-radius:0}}.C .hud{{font-size:18px}}.C .hp{{font-size:11px}}.C .s{{border-radius:26px}}
</style>'''+''.join(f'<div class="c {k}"><h2><em>{k}</em>{t}</h2><p>{d}</p><div class="s">{panel(k)}{hud}</div></div>' for k,t,d in info)
import glob
g=[x for x in glob.glob('gal/**/*.woff2',recursive=True) if x.endswith('/Galmuri11-Bold.woff2')] or glob.glob('gal/**/Galmuri11.woff2',recursive=True)
open('styles.html','w').write(html.replace('GALPATH',g[0] if g else ''))
print('galmuri',g)
