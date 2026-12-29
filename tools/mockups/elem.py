from lib import *
import math
EL={'물':'#4fa3ee','불':'#f0603a','흙':'#b5845a','나무':'#5db55c','전기':'#f6c52f'}
G={'물':'<path d="M24 7C32 18 37 24 37 30a13 13 0 01-26 0C11 24 16 18 24 7z" fill="#fff"/>',
'불':'<path d="M25 6c2 8 11 12 11 23a12 12 0 01-24 0c0-6 3-9 5-13 2 3 3 4 5 5 1-5 1-10 3-15z" fill="#fff"/>',
'흙':'<path d="M7 37l11-19 7 10 5-7 11 16z" fill="#fff"/>',
'나무':'<path d="M38 9C19 9 9 18 11 33c14 3 26-5 27-24z" fill="#fff"/><path d="M8 40C14 29 21 22 30 17" stroke="#5db55c" stroke-width="3" fill="none"/>',
'전기':'<path d="M27 6L12 27h10l-3 15 17-22H25z" fill="#fff"/>'}
def ic(e,s=30): return f'<svg class="el" width="{s}" height="{s}" viewBox="0 0 48 48"><circle cx="24" cy="24" r="21.500" fill="{EL[e]}" stroke="#2c1d3a" stroke-width="4"/><g transform="translate(24 24) scale(.68) translate(-24 -24)">{G[e]}</g></svg>'
def wheel():
    order=['물','불','나무','흙','전기']; cx,cy,R=250,232,158; o='<defs><marker id="ar" markerWidth="5" markerHeight="5" refX="3" refY="2.500" orient="auto"><path d="M0 0L5 2.500L0 5z" fill="#fff"/></marker></defs>'
    P=[(cx+R*math.sin(2*math.pi*i/5),cy-R*math.cos(2*math.pi*i/5)) for i in range(5)]
    for i in range(5):
        a=2*math.pi*i/5+.37; b=2*math.pi*(i+1)/5-.40
        o+=f'<path d="M{cx+R*math.sin(a):.1f} {cy-R*math.cos(a):.1f}A{R} {R} 0 0 1 {cx+R*math.sin(b):.1f} {cy-R*math.cos(b):.1f}" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" marker-end="url(#ar)"/>'
    h=''.join(f'<div class="nd {dict(불="rt",전기="lt").get(e,"")}" style="left:{x-44:.0f}px;top:{y-44:.0f}px">{ic(e,88)}<b>{e}</b></div>' for e,(x,y) in zip(order,P))
    return f'<div class="wh"><svg width="500" height="470">{o}</svg>{h}<div class="mid">화살표 방향 +50%<br>반대 방향 -25%</div></div>'
def enemies():
    ps={'물':('#7fc0f7','#e4f5ff','#2f7fd0'),'불':('#f58a5c','#ffe27a','#c93a2b'),'흙':('#c9a27a','#f1dfc6','#8a5f3c'),'나무':('#8bd07f','#e9f8c9','#3f8f4a'),'전기':('#fbdc6a','#ffffff','#e0982a')}
    r=''
    for e,c in ps.items():
        q=new(); q.push(46,42,.55); ghost(q,*c); r+=f'<div>{svg(q,92,84)}<span>{e}</span></div>'
    return f'<div class="en">{r}</div>'
def scene():
    r=new(); field(r,470,215)
    r.push(104,268,.62); ghost(r,'#7fc0f7','#e4f5ff','#2f7fd0'); r.pop()
    for x,y,k in((330,252,.62),(284,276,.5),(172,248,.5),(378,286,.5),(42,300,.5)): r.push(x,y,k); dust(r); r.pop()
    team2=((turtle,44,22,.56),(owl,112,14,.54),(vac,376,34,.5),(cat,316,12,.56))
    team(r,WALL-52)
    for i,(t,c) in enumerate(TABS):
        on=t=='팀'; x=3+i*104; y=WALL-(8 if on else 0); r.shape(rr(x,y,102,62 if on else 54,19),c if on else mix(c,'#6b5a80',.22))
    return svg(r,W,470,'field')
def slot(fn,x,y,k,n,e,m,mc): return f'<div class="sl"><span class="eb">{ic(e,30)}</span>{solo(fn,x,y,k,84,74)}<b>{n}</b><em style="background:{mc}">{m}</em></div>'
GOOD,BAD='#5fd08a','#c9c0d6'
prep=f'''<div class="ph">{scene()}{hud('12.4만','320').split('<div class="wave">')[0]}<div class="sc"></div><div class="nx"><h4>다음 침실 1-7</h4><div class="ln"><div><p>이번에 나올 적</p><span>{ic('물',38)}물</span><span>{ic('전기',38)}전기</span></div><div><p>중간 보스</p><span>{ic('물',38)}물</span></div></div><div class="bs">{ic('불',26)} 메인 보스까지 3스테이지. 속성은 불로 고정</div></div>
<section style="background-color:#e2dcf7"><header><h3>출전할 동료</h3><button class="all" style="background:#fff;color:#2c1d3a">추천 팀으로</button></header><div class="sls">{slot(vac,42,38,.56,'로봇청소기','전기','유리',GOOD)}{slot(cat,42,36,.56,'길고양이','전기','유리',GOOD)}{slot(turtle,42,37,.53,'거북이','흙','유리',GOOD)}{slot(owl,42,40,.52,'부엉이','물','불리',BAD)}</div>
<div class="nt">전기 적에게 약한 부엉이 대신 흙 동료를 넣으면 더 유리해요</div><div class="buy"><button class="one" style="flex:1">바꾸기</button><button class="ten">바로 출전<span style="font:16px Pre">5초 뒤 자동</span></button></div></section>{tabs('팀')}</div>'''
extra='''body{width:1130px;gap:64px}.l{width:500px;color:#fff}.l h2+p{font:17px/1.45 Pre;color:#cfc6e6;margin:6px 0 10px}.wh{position:relative;height:452px}.nd{position:absolute;width:88px;text-align:center}.nd b{display:block;font-size:24px;margin-top:-2px}.rt b,.lt b{position:absolute;top:28px;margin:0}.rt b{left:100px}.lt b{right:98px;white-space:nowrap}.mid{position:absolute;left:150px;right:150px;top:206px;text-align:center;font-size:23px;line-height:1.35}
.en{display:flex;justify-content:space-between;margin-top:14px}.en div{text-align:center;background:#d9a56f;border:3px solid #17102a;border-radius:18px;color:#2c1d3a;padding:6px 1px 8px}.en svg{display:block}.en span{font-size:19px}.l h2.b{margin-top:34px;font-size:26px}
.sc{position:absolute;inset:0 0 auto;height:0}.nx{position:absolute;left:14px;right:14px;top:58px;background:#fff;border:3px solid #2c1d3a;border-radius:20px;padding:10px 16px 12px}.nx h4{position:static;color:#2c1d3a;font-size:24px;text-align:left}.ln{display:flex;gap:34px;margin-top:4px}.ln p{font:15px Pre;color:#54466b;margin-bottom:5px}.ln span{display:inline-flex;align-items:center;gap:6px;font-size:22px;margin-right:14px}.bs{display:flex;align-items:center;gap:7px;font:15px Pre;margin-top:9px;color:#54466b}
.sls{display:flex;gap:7px}.sl{position:relative;flex:1 1 0;min-width:0;background:#fff;border:3px solid #2c1d3a;border-radius:16px;text-align:center;padding:10px 0 9px}.sl svg{display:block;margin:0 auto}.sl b{display:block;font-size:16px;margin:4px 0 6px}.sl em{font-style:normal;font-size:16px;border-radius:9px;padding:2px 12px}.eb{position:absolute;left:4px;top:4px}
.c>p,.l h2+p{height:auto!important;margin-bottom:22px!important}.nt{font:15px/1.45 Pre;color:#54466b;margin:14px 6px 0;word-break:keep-all}.buy{margin-top:14px}.ten{flex-direction:column;gap:0!important}'''
open('elem.html','w').write(f'<!doctype html><meta charset=utf-8><style>{css}{extra}</style><div class="l"><h2>다섯 속성의 상성</h2><p>하나에 강하고 하나에 약합니다. 나머지는 보통입니다.</p>{wheel()}<h2 class="b">같은 적도 속성마다 색이 달라요</h2>{enemies()}</div><div class="c"><h2>출전 준비</h2><p>스테이지를 시작할 때 적의 속성을 먼저 보여줍니다.</p>{prep}</div>')
