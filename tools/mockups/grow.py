from elemlib import *
def gun(r):
    r.push(-16,6,1.25,-22); r.shape(rr(-12,4,15,26,5),'#3b7dd8'); r.shape(rr(24,-9,36,17,5),'#ffd34d'); r.shape(rr(-20,-13,48,25,8),'#ff7a3d'); r.shape(rr(56,-13,11,25,4),'#ff7a3d')
    for p in((-8,-4),(-8,3),(14,-4),(14,3)): r.shape(ell(*p,4.4,4.2),'#ffffff',flat=True)
    r.shape(rr(-8,-3.4,22,6.4,2),'#ffffff',flat=True); r.pop()
def shotgun(r):
    r.push(-14,8,1.1,-22); r.shape("M-44,2 L-14,-8 L-10,12 L-40,28 Z",'#5fb7c4'); r.shape(rr(-6,8,13,18,5),'#5fb7c4'); r.shape(rr(16,-16,46,13,5),'#ffd34d'); r.shape(rr(16,-3,46,13,5),'#ffd34d'); r.shape(rr(-18,-17,40,28,8),'#ef7f92'); r.shape(rr(58,-19,9,32,4),'#ef7f92'); r.shape(ell(1,-3,8,8),'#a8642f',flat=True); r.shape(ell(-2,-5,1.6,1.6),'#5d3517',flat=True); r.shape(ell(3,-1,1.6,1.6),'#5d3517',flat=True); r.pop()
def sc1(r,c='#e5484d',chk=False):
    r.shape("M-46,-26 C-20,-10 20,-10 46,-26 L42,-6 L4,40 L-4,40 L-42,-6 Z",c)
    if chk:
        for x,y in((-20,-4),(0,4),(20,-4),(-10,12),(10,12),(0,24)): r.shape(f"M{x},{y-7} L{x+7},{y} L{x},{y+7} L{x-7},{y} Z",'#fffaf0',flat=True)
    r.shape(rr(-50,-34,100,15,7),dark(c,.12))
def sc2(r): sc1(r,'#38a3a5',True)
def ball(r):
    for i in range(10): a=math.pi*i/5; r.shape(ell(34*math.sin(a),-34*math.cos(a),8,8),'#f6c52f',sw=4)
    r.shape(ell(0,0,34,34),'#f6c52f'); r.shape(ell(-9,-3,3.6,5),INK,flat=True); r.shape(ell(9,-3,3.6,5),INK,flat=True); r.line("M-7,9 C-3,14 3,14 7,9",INK,3)
def doll(r):
    B='#c9a0d8'; r.shape(ell(0,22,24,22),B)
    for f in(1,-1): r.push(fx=f); r.shape(ell(-22,-32,11,12),B); r.shape(ell(-24,16,9,14),B); r.shape(ell(-13,42,11,8),B); r.pop()
    r.shape(ell(0,-12,30,26),B); r.shape(ell(0,-3,13,9),'#fffaf0',flat=True); r.shape(ell(0,-7,5,3.6),INK,flat=True)
    r.line("M-16,-20 L-8,-12 M-8,-20 L-16,-12",INK,3.6); r.shape(ell(12,-16,4,5),INK,flat=True); r.line("M-6,20 L6,28 M-4,28 L4,20",'#7d5a8c',3)
GR={'일반':'#bcc6d4','희귀':'#6db4f2','영웅':'#b48be8','전설':'#ffc845'}
star=lambda on:f'<svg width="25" height="25" viewBox="0 0 24 24"><path d="M12 2l3 6.800 7.200.700-5.500 4.800 1.700 7.200L12 17.700 5.600 21.500l1.700-7.200L1.800 9.500 9 8.800z" fill="{"#ffc845" if on else "#ffffff"}" stroke="#2c1d3a" stroke-width="2.200" stroke-linejoin="round"/></svg>'
lock='<svg width="17" height="19" viewBox="0 0 20 22"><path d="M5 10V7a5 5 0 0110 0v3" fill="none" stroke="#75688a" stroke-width="2.600"/><rect x="2" y="10" width="16" height="11" rx="3" fill="#75688a"/></svg>'
def sk(lv,n,d,on): return f'<div class="sk {"" if on else "off"}"><i>{lv}</i><div><b>{n}</b><p>{d}</p></div>{"" if on else lock}</div>'
team_p=f'''<div class="top"><div class="pt">{solo(cat,50,44,.72,100,92)}<span>{ic("전기",32)}</span></div><div class="nm"><h3>길고양이 <small>Lv.18</small></h3><div class="st">{"".join(star(i<2) for i in range(5))}</div></div></div>
<div class="two"><button class="gold2">레벨 올리기<span>{coin}1.1만</span></button><button class="star2">3성으로 올리기<span>같은 동료 1 / 2</span></button></div>
<div class="sks">{sk('1','정전기 발톱','적 하나를 공격',1)}{sk('10','번개 할퀴기','옆 적에게 번짐',1)}{sk('25','급소 노리기','보스 피해 증가',0)}{sk('40','털 세우기','주변 적 기절',0)}</div>
<div class="sp"><i>3성</i><div><b>특수 스킬 아홉 목숨</b><p>방어선이 무너질 때 한 번 버텨요. 카드 없이 항상 작동</p></div></div>'''
def it(fn,g,k,n=''): return f'<div class="it" style="background:{mix(GR[g],"#ffffff",.25)}">{solo(fn,38,36,k,76,70)}<em>{n}</em></div>'
def eq(fn,g,k,t,n,e): return f'<div class="eq" style="background:{mix(GR[g],"#ffffff",.25)}">{solo(fn,58,42,k,116,80)}<b>{n}</b><p>{e}</p></div>'
item_p=f'''<div class="seg"><span>능력치</span><span class="on">장비</span></div><div class="eqs">{eq(gun,'희귀',.8,'총','뼈다귀 권총','희귀. 균형형')}{eq(sc1,'영웅',.8,'스카프','빨간 스카프','영웅. 공격력')}{eq(ball,'일반',.78,'장난감','삑삑이 공','일반. 공격 속도')}</div>
<div class="inv">{it(gun,'일반',.55,'3/3')}{it(shotgun,'일반',.58,'2/3')}{it(shotgun,'희귀',.58,'1/3')}{it(sc1,'일반',.58,'3/3')}{it(sc2,'희귀',.58,'1/3')}{it(ball,'일반',.55,'2/3')}{it(doll,'일반',.58,'1/3')}{it(doll,'희귀',.58,'1/3')}</div><button class="mg">같은 것 3개씩 합쳐 등급 올리기</button>'''
ex='''body{width:984px}.top{display:flex;gap:12px;align-items:center}.pt{position:relative;width:96px;height:80px;flex:none;border:3px solid #2c1d3a;border-radius:18px;background:#fbe7a6;overflow:hidden}.pt svg{display:block;margin:-2px 0 0 -4px}.pt span{position:absolute;left:3px;top:3px}.pt span svg{margin:0}.st{display:flex;gap:3px;margin-top:4px}
.two{display:flex;gap:8px;margin:9px 0}.two button{flex:1;height:56px;flex-direction:column;gap:1px;font-size:18px}.two span{display:flex;align-items:center;gap:5px;font-size:16px}.gold2{background:#ffd34d}.star2{background:#fff}
.sks{display:grid;grid-template-columns:1fr 1fr;gap:7px}.sk{display:flex;align-items:center;gap:8px;background:#fff;border:3px solid #2c1d3a;border-radius:13px;height:50px;padding:0 8px}.sk i,.sp i{font-style:normal;background:#2c1d3a;color:#fff;border-radius:8px;padding:2px 7px;font-size:15px;flex:none}.sk div{flex:1;min-width:0}.sk b{font-size:16px;display:block;white-space:nowrap}.sk p{font:13px Pre;color:#54466b;white-space:nowrap}.sk.off{background:#e9e4f2}.sk.off b,.sk.off p{color:#75688a}
.sp{display:flex;gap:11px;align-items:center;background:#ffe9a8;border:3px solid #2c1d3a;border-radius:15px;margin-top:8px;padding:7px 11px;height:64px}.sp b{font-size:18px}.sp p{font:14px/1.35 Pre;color:#54466b}
.seg{display:flex;border:3px solid #2c1d3a;border-radius:14px;overflow:hidden;height:38px;margin-bottom:9px;background:#fff}.seg span{flex:1;text-align:center;line-height:32px;font-size:18px}.seg .on{background:#2c1d3a;color:#fff}
.eqs{display:flex;gap:7px}.eq{flex:1 1 0;min-width:0;border:3px solid #2c1d3a;border-radius:16px;text-align:center;padding:2px 0 7px}.eq svg{display:block;margin:0 auto}.eq b{display:block;font-size:17px}.eq p{font:14px Pre;color:#2c1d3a;margin-top:2px}
.inv{display:grid;grid-template-columns:repeat(8,1fr);gap:5px;margin:8px 0}.it{position:relative;height:63px;border:3px solid #2c1d3a;border-radius:12px;overflow:hidden}.inv{grid-template-columns:repeat(4,1fr)}.it svg{display:block;margin:-7px auto 0}.it em{position:absolute;right:5px;bottom:3px;font-style:normal;font-size:15px;background:#fff;border-radius:6px;padding:0 5px}.mg{width:100%;height:40px;background:#ffd34d;font-size:18px}'''
open('grow.html','w').write(f'<!doctype html><meta charset=utf-8><style>{css}{ex}</style><div class="c"><h2>동료 키우기</h2><p>레벨은 골드로, 성은 같은 동료로 올립니다. 3성에서 특수 스킬이 열립니다.</p>{phone("팀",team_p,"12.4만","320")}</div><div class="c"><h2>강아지 장비</h2><p>뽑기에서 나온 총, 스카프, 장난감을 끼웁니다.</p>{phone("강화",item_p,"12.4만","320")}</div>')
