from chars import *
from hero import dog
W,H=420,860; WALL=404
def cat(r):
    G='#8e97ad'; r.shadow(0,70,38,9)
    r.shape("M22,56 C52,56 60,30 50,8 C40,10 44,34 20,40 Z",G); r.shape(ell(0,46,28,26),G); r.shape(ell(-13,68,11,7),'#fffaf0'); r.shape(ell(13,68,11,7),'#fffaf0')
    for f in(1,-1): r.push(fx=f); r.shape("M-44,-8 L-42,-54 L-10,-36 Z",G); r.shape("M-37,-18 L-36,-42 L-19,-31 Z",'#f6a5ab',flat=True); r.pop()
    r.shape(ell(0,0,48,40),G)
    for x in(-10,0,10): r.line(f"M{x},-37 L{x*.8},-24",'#5f6883',5)
    r.shape(ell(0,16,20,13),'#fffaf0',flat=True)
    for f in(1,-1):
        r.push(fx=f); r.shape(ell(-20,-2,9,11),'#ffe27a',flat=True); r.shape(ell(-19,-1,4.5,9),INK,flat=True); r.line("M-30,-16 L-12,-11",INK,4.5); r.line("M-32,12 L-54,8 M-32,18 L-54,20",INK,2.4); r.pop()
    r.shape("M-6,8 L6,8 L0,15 Z",'#f0728f',flat=True); r.line("M-9,21 C-5,25 -1,23 0,17 C1,23 5,25 9,21",INK,3)
def turtle(r):
    S,L,G='#b9783f','#d9a062','#9ad36b'; r.shadow(0,64,50,9)
    r.shape("M-58,30 C-62,-26 -30,-44 0,-44 C30,-44 62,-26 58,30 C54,52 -54,52 -58,30 Z",S)
    for f in(1,-1): r.push(fx=f); r.line("M-55,2 L-36,8 M-55,28 L-36,26",dark(S,.3),3.4); r.pop()
    for f in(1,-1):
        r.push(fx=f); r.shape(ell(-19,50,12,12),G); r.shape("M-36,64 C-38,52 -28,50 -20,52 C-10,52 -6,56 -7,64 Z",'#fffaf0'); r.line("M-26,56 L-22,60",'#e5484d',3); r.pop()
    r.shape("M-36,14 C-36,-14 36,-14 36,14 C38,44 24,56 0,56 C-24,56 -38,44 -36,14 Z",'#fbe6b4')
    r.line("M-33,20 C-12,25 12,25 33,20 M-31,37 C-12,42 12,42 31,37",'#d9b26a',3.2)
    for f in(1,-1): r.push(fx=f); r.shape("M-34,6 C-48,4 -60,16 -56,28 C-52,38 -40,32 -36,24 C-32,18 -28,10 -34,6 Z",G); r.pop()
    r.shape("M31,-34 L50,-44 L46,-30 L52,-20 L31,-26 Z",'#e5484d')
    r.shape(ell(0,-24,34,30),G); r.shape("M-33,-36 C-18,-46 18,-46 33,-36 L33,-25 C16,-35 -16,-35 -33,-25 Z",'#e5484d')
    for f in(1,-1): r.shape(ell(-13*f,-17,6,8),INK,flat=True); r.shape(ell(-13*f+2,-20,2.4,2.8),'#ffffff',flat=True); r.shape(ell(-23*f,-8,5,3.4),'#f39a8b',flat=True)
    r.line("M-8,-6 C-4,0 4,0 8,-6",INK,3)
def gorilla(r):
    G='#5d5876'; r.shadow(0,78,56,10)
    r.shape(ell(0,46,44,36),G)
    for f in(1,-1): r.push(fx=f); r.shape(ell(-50,46,17,30),G); r.shape(ell(-42,0,11,12),'#d9b3a2'); r.pop()
    r.shape(ell(0,-6,44,42),G); r.shape("M-32,-8 C-32,-24 -6,-24 0,-14 C6,-24 32,-24 32,-8 C38,28 -38,28 -32,-8 Z",'#e8c4b2',flat=True)
    r.shape("M-44,-20 C-40,-58 40,-58 44,-20 C20,-30 -20,-30 -44,-20 Z",'#3b7dd8'); r.shape("M-30,-26 C-10,-32 10,-32 30,-26 L36,-14 C10,-22 -10,-22 -36,-14 Z",'#2f63ad')
    for f in(1,-1): r.shape(ell(-14*f,-4,5.5,7),INK,flat=True); r.shape(ell(-14*f+2,-7,2.2,2.6),'#ffffff',flat=True)
    r.line("M-12,12 C-6,18 6,18 12,12",INK,3.4); r.line("M-20,28 L0,46 L20,28",'#e5484d',4); r.shape(ell(0,50,9,8),'#ffd34d')
def box(r):
    r.shadow(0,74,86,14)
    r.shape("M-62,-22 L0,-40 L62,-22 L0,-2 Z",'#6b4226')
    for x,y,k in((-26,-62,1),(22,-74,1.3),(4,-44,.8),(48,-50,.8)): r.push(x,y,k); r.shape("M0,-14 L4,-4 L14,0 L4,4 L0,14 L-4,4 L-14,0 L-4,-4 Z",'#ffe45c',sw=4); r.pop()
    r.shape("M-62,-22 L0,-2 L0,74 L-62,50 Z",'#d79a55'); r.shape("M62,-22 L0,-2 L0,74 L62,50 Z",'#e8b36f')
    r.shape("M-62,-22 L0,-2 L-26,18 L-90,-6 Z",'#efc182'); r.shape("M62,-22 L0,-2 L26,18 L90,-6 Z",'#f6cd92')
    r.push(33,38); 
    r.shape(ell(0,6,11,9),'#a8642f',flat=True)
    for x,y in((-12,-5),(-4,-11),(5,-11),(13,-5)): r.shape(ell(x,y,4.4,5.4),'#a8642f',flat=True)
    r.pop()
def paw(c='#e5484d'):
    r=Vec('A'); r.st='A'; r.push(24,25); r.shape(ell(0,8,13,11),c,flat=True)
    for x,y in((-15,-4),(-6,-13),(6,-13),(15,-4)): r.shape(ell(x,y,5,6.4),c,flat=True)
    return f'<svg viewBox="0 0 48 48" class="paw">{"".join(r.o)}</svg>'
def svg(r,w,h,cls='',vb=None): return f'<svg class="{cls}" width="{w}" height="{h}" viewBox="{vb or f"0 0 {w} {h}"}"><defs>{"".join(r.defs)}</defs>{"".join(r.o)}</svg>'
cnt=[0]
def new():
    r=Vec('A'); cnt[0]+=1; r.n=cnt[0]*10000; return r
def solo(fn,x,y,k,w,h):
    r=new(); r.push(x,y,k); fn(r); return svg(r,w,h)
TABS=[('강화','#f2b84b'),('팀','#a99be8'),('미션','#5fb7c4'),('뽑기','#ef7f92')]
def field(r,h,rugy):
    woods=['#d9a56f','#d19a63','#deae7a']
    for i in range(7): r.shape(f"M{i*60},0 L{i*60+60},0 L{i*60+60},{h} L{i*60},{h} Z",woods[i%3],flat=True); r.line(f"M{i*60},0 L{i*60},{h}",'#b57f4c',3)
    for i,y in enumerate((150,380,270,340,90,300,240)): r.line(f"M{i*60},{y} L{i*60+60},{y}",'#b57f4c',3)
    r.shape(ell(210,rugy,180,96),'#7fb8a4'); r.shape(ell(210,rugy,154,78),'#a5d3bf',flat=True); r.shape(ell(210,rugy,116,56),'#8cc4ae',flat=True)
def team(r,y):
    for fn,x,dy,k in((turtle,44,22,.56),(owl,112,14,.54),(vac,376,34,.5),(cat,316,12,.56)): r.push(x,y+dy,k); fn(r); r.pop()
    r.push(208,y-14,.7); dog(r); r.pop()
def battle(active):
    r=new(); field(r,470,215)
    for x,y,k in((66,168,.6),(338,240,.55),(98,246,.5),(236,136,.5),(384,172,.5)): r.push(x,y,k); dust(r); r.pop()
    r.push(302,168,.66); cup(r); r.pop(); r.push(168,196,.72); ghost(r); r.pop()
    for x,y in((262,286),(248,256)): r.push(x,y,.5,-112); bone(r); r.pop()
    for x,y in((104,300),(118,280)): r.push(x,y,.55,6); ice(r); r.pop()
    team(r,WALL-52)
    for i,(t,c) in enumerate(TABS):
        on=t==active; x=3+i*104; y=WALL-(8 if on else 0); h=62 if on else 54
        r.shape(rr(x,y,102,h,19),c if on else mix(c,'#6b5a80',.22)); 
        for a,b in((16,13),(86,13)): r.line(f"M{x+a},{y+b} L{x+a+(8 if a<50 else -8)},{y+b+5}",dark(c,.35),3)
    return svg(r,W,470,'field')
coin='<svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.500" fill="#ffc93d" stroke="#2c1d3a" stroke-width="2.6"/><path d="M9 8.500v7M9 8.500h4a2 2 0 010 4H9" fill="none" stroke="#a8642f" stroke-width="2.200" stroke-linecap="round"/></svg>'
gem='<svg class="ic" viewBox="0 0 24 24"><path d="M6 4h12l4 6-10 11L2 10z" fill="#6fd3ff" stroke="#2c1d3a" stroke-width="2.400" stroke-linejoin="round"/><path d="M6.500 9.500h5l-2-3.500z" fill="#e4f8ff"/></svg>'
def hud(g,m): return f'''<div class="hud"><span class="cur">{coin}{g}</span><span class="cur">{gem}{m}</span><span class="spd">2배속</span></div>
<div class="wave"><i></i><b>침실 1-6</b><em>웨이브 6 / 10</em></div>'''
def tabs(a): return '<nav>'+''.join(f'<span class="{"on" if t==a else ""}">{t}</span>' for t,_ in TABS)+'</nav>'
def phone(a,body,g,m): 
    c=dict(TABS)[a]; return f'<div class="ph">{battle(a)}{hud(g,m)}<section style="background-color:{mix(c,"#ffffff",.62)};--c:{c}">{body}</section>{tabs(a)}<div class="hp"><i></i><b>방어선 850</b></div></div>'
def up(n,l,a,b,c): return f'<div class="row"><div><b>{n}</b><small>Lv.{l}</small><p>{a} <u>{b}</u></p></div><button class="gold">{coin}{c}</button></div>'
s1=phone('강화','<header><h3>강아지 <small>Lv.24</small></h3><button class="all">모두 강화</button></header>'+up('공격력',24,'132','+6','1.2만')+up('공격 속도',11,'초당 2.4발','+0.1','1.8만')+up('치명타',8,'16%','+2%','2.1만')+up('방어선 체력',15,'1,000','+80','9,400'),'12.4만','320')
def ms(n,s,e,done): return f'<div class="row {"done" if done else ""}"><div><b>{n}</b><small>{s}</small><p>{e}</p></div>'+(f'<span class="stamp">{paw()}</span>' if done else f'<button class="ok">완료 {gem}100</button>')+'</div>'
s3=phone('미션',f'<header><h3>오늘의 미션</h3><span class="slots">{paw()}{paw()}{paw("#b9d3d8")}{paw("#b9d3d8")}</span></header>'+ms('강아지 산책','20분','강아지 공격력 +20% 적용 중',1)+ms('청소','한 구역','방치 골드 +20% 적용 중',1)+ms('운동','20분','하면 방어선 체력 +20%',0)+ms('책읽기','15분','하면 카드 다시 뽑기 +1번',0)+'<a>나만의 미션 추가</a>','12.4만','320')
s4=phone('뽑기',f'<div class="gx"><div class="bx">{solo(box,100,102,.98,200,190)}</div><div class="gt"><h3>택배 뜯기</h3><p>동료와 아이템이 들어 있어요</p><a>확률 보기</a></div></div><div class="pick">{solo(gorilla,36,36,.52,72,80)}<div><b>고릴라 코치</b><p>18번 더 뜯으면 확정</p><div class="bar"><i></i></div></div><button class="chg">변경</button></div><div class="buy"><button class="one">1번 뜯기<span>{gem}50</span></button><button class="ten">10번 뜯기<span>{gem}500</span></button></div>','12.4만','520')
def big():
    r=new(); field(r,H,250)
    for x,y,k in((80,170,.8),(350,300,.7),(80,320,.7)): r.push(x,y,k); dust(r); r.pop()
    r.push(300,190,.9); cup(r); r.pop(); r.push(176,250,.95); ghost(r); r.pop()
    for i,c in enumerate(['#f2b84b','#a99be8','#5fb7c4','#ef7f92']): r.shape(rr(3+i*104,724,102,56,19),c)
    r.push(0,0); team(r,682); r.pop(); return svg(r,W,H,'field')
def card(fn,k,x,y,tag,tc,n,d,on=''): return f'<div class="cd {on}"><span class="tg" style="background:{tc}">{tag}</span>{solo(fn,x,y,k,108,96)}<b>{n}</b><p>{d}</p></div>'
s2=f'<div class="ph">{big()}<div class="dim"></div><div class="lv">레벨 7</div><h4>능력을 하나 고르세요</h4><div class="cds">'+card(owl,.72,54,52,'새 능력','#5fb7c4','얼음 화살비','부엉이가 넓은 범위를 얼려요')+card(dog,.42,50,40,'강화','#f2b84b','총알 추가','강아지가 한 발 더 쏴요','on')+card(cat,.72,53,46,'링크','#ef7f92','얼음 발톱','얼어붙은 적에게 피해 2배')+f'</div><div class="auto"><div><b>자동 선택</b><p>공격 위주로 2초 뒤에 골라요</p></div><span class="tog"><i></i></span></div><button class="re">다시 뽑기 2번 남음</button></div>'
jua=open('jua/package/index.css').read().replace('./files','jua/package/files')
css=jua+'''@font-face{font-family:Pre;src:url(pret/package/dist/web/static/woff2/Pretendard-SemiBold.woff2)}
*{box-sizing:border-box;margin:0;padding:0}body{width:1920px;padding:40px 48px 48px;background:#2b2440;font-family:Jua;color:#2c1d3a;display:flex;gap:48px}
.c{width:420px}h2{font-weight:400;color:#fff;font-size:32px}.c>p{font:17px/1.45 Pre;color:#cfc6e6;margin:6px 0 18px;height:50px}
.ph{position:relative;width:420px;height:860px;border-radius:34px;overflow:hidden}.field{position:absolute;left:0;top:0}
b,h3,h4{font-weight:400}button{font:inherit;color:inherit;border:3px solid #2c1d3a;border-radius:14px;display:inline-flex;align-items:center;justify-content:center;gap:5px}
.ic{width:21px;height:21px;flex:none}
.hud{position:absolute;left:14px;right:14px;top:14px;display:flex;gap:8px}.cur,.spd{height:34px;padding:0 13px 0 7px;border-radius:17px;background:#2c1d3a;color:#fff;font-size:18px;display:flex;align-items:center;gap:6px}.spd{margin-left:auto;padding:0 13px;background:#fff;color:#2c1d3a;border:3px solid #2c1d3a}
.wave{position:absolute;left:14px;right:14px;top:56px;height:28px;border-radius:14px;background:#2c1d3a;color:#fff;overflow:hidden;font-size:15px;line-height:28px}.wave i{position:absolute;inset:3px auto 3px 3px;width:55%;border-radius:11px;background:#3f94e0}.wave b{position:absolute;left:14px}.wave em{position:absolute;right:14px;font-style:normal}
nav{position:absolute;left:3px;top:404px;display:flex;gap:2px}nav span{width:102px;height:54px;line-height:54px;text-align:center;font-size:21px;opacity:.78}nav .on{font-size:26px;opacity:1;margin-top:-6px;height:60px;line-height:60px}
.hp{position:absolute;left:14px;top:90px;width:178px;height:24px;border-radius:12px;background:#2c1d3a;color:#fff;font-size:14px;line-height:24px;overflow:hidden}.hp i{position:absolute;inset:3px auto 3px 3px;width:82%;border-radius:9px;background:#e5484d}.hp b{position:relative;padding-left:12px}
section{position:absolute;left:0;right:0;top:460px;bottom:0;padding:16px 14px 12px;background-image:linear-gradient(45deg,transparent 48.500%,rgba(255,255,255,.55) 48.500% 51.500%,transparent 51.500%),linear-gradient(-45deg,transparent 48.500%,rgba(255,255,255,.55) 48.500% 51.500%,transparent 51.500%);background-size:46px 46px}
header{display:flex;align-items:center;justify-content:space-between;height:42px;margin-bottom:8px;padding:0 4px}h3{font-size:26px}h3 small{font-size:19px;opacity:.7}
.all{height:40px;padding:0 18px;background:#e5484d;color:#fff;font-size:19px}
.row{display:flex;align-items:center;justify-content:space-between;background:#fff;border:3px solid #2c1d3a;border-radius:16px;height:66px;padding:0 10px 0 15px;margin-bottom:8px}.row b{font-size:20px}.row small{font:14px Pre;margin-left:7px;color:#75688a}.row p,.pick p,.gt p{font:15px/1.4 Pre;color:#54466b}.row u{text-decoration:none;color:#1f8a5b}
.gold{height:42px;min-width:98px;background:#ffd34d;font-size:18px}.ok{height:42px;padding:0 12px;background:#5fd08a;font-size:18px}
.row.done{background:#e6f3f1}.stamp{transform:rotate(-14deg);margin-right:14px}.stamp .paw{width:50px;height:50px;display:block}.slots{display:flex;gap:3px}.slots .paw{width:34px;height:34px}
section>a{display:block;text-align:center;font:16px Pre;text-decoration:underline;text-underline-offset:4px;margin-top:2px}
.gx{display:flex;align-items:center;margin-top:-6px}.bx{flex:none;margin-left:-6px}.gt h3{margin-bottom:4px}.gt a{display:inline-block;font:15px Pre;text-decoration:underline;text-underline-offset:4px;margin-top:8px}
.pick{display:flex;align-items:center;gap:12px;background:#fff;border:3px solid #2c1d3a;border-radius:16px;padding:7px 12px 7px 8px;height:94px}.pick>div{flex:1}.pick b{font-size:20px}.bar{height:14px;border-radius:7px;background:#2c1d3a;padding:3px;margin-top:6px}.bar i{display:block;height:8px;width:64%;border-radius:4px;background:#ffd34d}.chg{height:38px;padding:0 12px;background:#fff;font-size:16px}
.buy{display:flex;gap:10px;margin-top:12px}.buy button{height:66px;font-size:19px;gap:10px}.buy span{display:flex;align-items:center;gap:4px}.one{flex:1;background:#fff;flex-direction:column;gap:0!important}.ten{flex:1.5;background:#ffd34d;font-size:22px!important}
.dim{position:absolute;inset:0;background:#2c1d3a;opacity:.62}.lv{position:absolute;left:50%;top:238px;transform:translateX(-50%);background:#3f94e0;color:#fff;border:3px solid #2c1d3a;border-radius:14px;padding:4px 18px;font-size:20px}h4{position:absolute;left:0;right:0;top:286px;text-align:center;color:#fff;font-size:30px}
.cds{position:absolute;left:12px;right:12px;top:350px;display:flex;gap:9px;align-items:flex-start}.cd{flex:1 1 0;min-width:0;height:246px;background:#fff;border:4px solid #2c1d3a;border-radius:20px;padding:9px 7px;text-align:center}.cd svg{display:block;margin:6px auto 2px}.cd b{font-size:19px;display:block}.cd p{font:14px/1.4 Pre;color:#54466b;margin-top:5px;word-break:keep-all}.tg{display:inline-block;border-radius:9px;padding:2px 11px;font-size:16px}.cd.on{margin-top:-12px;height:264px;box-shadow:0 0 0 6px #ffd34d}
.auto{position:absolute;left:12px;right:12px;top:626px;height:66px;background:#fff;border:3px solid #2c1d3a;border-radius:16px;display:flex;align-items:center;justify-content:space-between;padding:0 14px}.auto b{font-size:19px}.auto p{font:15px Pre;color:#54466b;margin-top:2px}.tog{width:58px;height:32px;border-radius:16px;background:#5fd08a;border:3px solid #2c1d3a;position:relative}.tog i{position:absolute;right:2px;top:2px;width:22px;height:22px;border-radius:50%;background:#fff;border:3px solid #2c1d3a}
.re{position:absolute;left:50%;top:704px;transform:translateX(-50%);height:46px;padding:0 20px;background:#ffd34d;font-size:19px}'''
caps=[('강화','위에서는 전투가 계속 돌아가고, 아래에서 골드로 키웁니다.',s1),('카드 선택','전투를 눌러 크게 본 화면. 가만히 두면 알아서 고릅니다.',s2),('미션','실제로 한 일을 누르면 발도장과 보석을 받습니다.',s3),('뽑기','보석으로 택배를 뜯습니다. 확정까지 남은 횟수가 늘 보입니다.',s4)]
open('screens.html','w').write(f'<!doctype html><meta charset=utf-8><style>{css}</style>'+''.join(f'<div class="c"><h2>{t}</h2><p>{d}</p>{p}</div>' for t,d,p in caps))
