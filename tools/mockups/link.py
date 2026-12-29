from elemlib import *
def raccoon(r):
    G='#9a8f9c'; D='#4f4459'; r.shadow(0,72,42,9)
    r.shape("M24,58 C60,64 74,30 58,10 C44,8 50,38 22,40 Z",G); r.line("M50,18 L64,24 M46,34 L62,42",D,7)
    r.shape(ell(0,46,31,27),G)
    for f in(1,-1): r.push(fx=f); r.shape(ell(-34,-32,15,15),G); r.shape(ell(-34,-31,8,8),D,flat=True); r.pop()
    r.shape(ell(0,-2,50,41),G); r.shape("M-50,2 C-38,-24 -10,-16 0,-6 C10,-16 38,-24 50,2 C40,22 14,16 0,8 C-14,16 -40,22 -50,2 Z",D,flat=True)
    r.shape(ell(0,20,17,12),'#fffaf0',flat=True)
    for f in(1,-1): r.shape(ell(-20*f,-1,8,9),'#ffffff',flat=True); r.shape(ell(-19*f,0,5,6.5),INK,flat=True)
    r.shape(ell(0,13,7,5),INK,flat=True); r.line("M-7,24 C-3,28 3,28 7,24",INK,3)
    r.shape("M-30,48 L30,48 L25,76 L-25,76 Z",'#4fa3ee')
    for x,y,k in((-18,46,10),(-2,42,12),(16,46,10),(4,32,6)): r.shape(ell(x,y,k,k),'#e8f8ff',sw=3)
    for f in(1,-1): r.shape(ell(31*f,58,9,9),G)
def chick(r):
    Y='#ffd34d'; r.shadow(0,60,38,9)
    for x in(-14,14): r.line(f"M{x},46 L{x},60 M{x-8},62 L{x},58 L{x+8},62",'#e8792f',5)
    r.shape("M0,-88 C10,-70 30,-66 24,-34 L-24,-34 C-32,-58 -12,-60 0,-88 Z",'#f0603a'); r.shape("M0,-66 C6,-56 14,-52 12,-36 L-12,-36 C-16,-50 -4,-52 0,-66 Z",'#ffc23d',flat=True)
    r.shape(ell(0,4,48,46),Y)
    for f in(1,-1):
        r.push(fx=f); r.shape("M-44,0 C-66,0 -68,24 -44,30 C-38,20 -38,8 -44,0 Z",dark(Y,.1)); r.shape(ell(-18,-6,8,10),INK,flat=True); r.line("M-31,-24 L-10,-17",INK,6); r.shape(ell(-32,10,8,5.5),'#ff8f86',flat=True); r.pop()
        r.shape(ell(-18*f+2.5,-10,3.2,3.6),'#ffffff',flat=True)
    r.shape("M-12,4 L12,4 L0,19 Z",'#f28a2e')
def mole(r):
    B='#8a624a'; r.shadow(0,76,46,9)
    r.shape(ell(0,2,40,46),B); r.shape("M-3,-44 C-4,-54 -2,-60 0,-64 L5,-62 C3,-56 3,-50 4,-44 Z",'#5db55c',sw=4)
    r.shape("M2,-62 C-8,-84 -32,-80 -34,-66 C-22,-54 -8,-54 2,-62 Z",'#7cc96a',sw=4); r.shape("M2,-62 C10,-82 32,-78 34,-64 C24,-54 10,-54 2,-62 Z",'#7cc96a',sw=4)
    r.shape(ell(0,2,24,17),'#e8c4a8',flat=True); r.shape(ell(0,-6,13,10),'#ff8fa0'); 
    for f in(1,-1): r.shape(ell(-20*f,-16,5,6.5),INK,flat=True); r.shape(ell(-20*f+1.5,-18,2,2.3),'#ffffff',flat=True)
    r.shape("M-7,10 L7,10 L6,19 L-6,19 Z",'#ffffff',sw=3)
    r.shape("M-42,34 L42,34 L33,78 L-33,78 Z",'#d9693f'); r.shape(rr(-49,24,98,17,6),'#ec8355')
    for f in(1,-1):
        r.shape(ell(30*f,24,13,10),'#e8c4a8')
def bird(r):
    B='#a9714a'
    r.shape("M22,8 L52,0 L46,18 Z",dark(B,.2)); r.shape(ell(0,0,32,29),B); r.shape(ell(-3,11,21,17),'#fff4e2',flat=True)
    r.shape("M4,-2 C24,-8 32,8 14,18 C4,16 2,8 4,-2 Z",dark(B,.2),sw=4); r.shape("M-29,-13 C-20,-34 18,-34 27,-12 C10,-20 -14,-20 -29,-13 Z",dark(B,.28),flat=True)
    for x in(-17,3): r.shape(ell(x,-4,4.6,6),INK,flat=True)
    r.shape("M-14,0 L-2,0 L-9,10 Z",'#ffb03b',sw=3.5)
def sparrow(r):
    r.shadow(0,62,46,9)
    for x,y,k in((24,-28,.86),(-26,-6,.95),(18,34,1.0)): r.push(x,y,k); bird(r); r.pop()
    r.shape("M-52,-2 C-72,-12 -78,4 -70,14 C-58,14 -52,8 -52,-2 Z",'#7cc96a',sw=4)
def worm(r):
    L='#8fd16f'; r.shadow(0,72,58,9)
    for x,y,a in((36,34,17),(24,12,20)): r.shape(ell(x,y,a,a),L)
    r.shape(ell(0,-18,36,34),L)
    for f in(1,-1): r.line(f"M{-14*f},-48 L{-22*f},-66",INK,5); r.shape(ell(-23*f,-69,6,6),'#f6c52f',sw=4)
    for f in(1,-1): r.shape(ell(-15*f,-18,14,14),'#ffffff',sw=4.5); r.shape(ell(-13*f,-17,5.5,7),INK,flat=True); r.shape(ell(-13*f+2,-20,2,2.3),'#ffffff',flat=True)
    r.line("M-2,-19 L2,-19",INK,4); r.line("M-8,4 C-3,9 3,9 8,4",INK,3)
    r.shape("M-62,28 L0,42 L62,28 L62,60 L0,76 L-62,60 Z",'#5db55c'); r.shape("M-56,24 C-34,20 -12,26 0,36 C12,26 34,20 56,24 L56,54 C34,50 12,56 0,66 C-12,56 -34,50 -56,54 Z",'#fffaf0'); r.line("M0,38 L0,64 M-44,34 L-14,40 M-44,44 L-14,50 M44,34 L14,40 M44,44 L14,50",'#c9b99b',3)
N=[(owl,'부엉이','물',.98,2),(worm,'책벌레','나무',.92,4),(mole,'화분 두더지','흙',.92,0),(raccoon,'빨래 너구리','물',.98,-10),(gorilla,'고릴라 코치','불',.88,-16),(turtle,'거북이 러너','흙',1.05,2),(vac,'로봇청소기','전기',.98,8),(chick,'매운 병아리','불',.92,12),(sparrow,'참새 떼','나무',.92,2),(cat,'길고양이','전기',.98,-6)]
LK=[('한밤의 독서','적을 재워요'),('덩굴 화분','적을 묶어요'),('진흙탕','적이 느려져요'),('사우나 증기','적 방어력을 낮춰요'),('용암 구르기','한 줄을 태워요'),('자석 방벽','방어선을 지켜요'),('과열 폭주','크게 폭발해요'),('불새 떼','쫓아가서 태워요'),('천둥 깃털','번개가 번져요'),('얼음 발톱','언 적에게 피해 2배')]
cx,cy,R=620,620,480
P=[(cx+R*math.sin(math.pi*i/5),cy-R*math.cos(math.pi*i/5)) for i in range(10)]
o=''.join(f'<line x1="{P[i][0]:.0f}" y1="{P[i][1]:.0f}" x2="{P[(i+1)%10][0]:.0f}" y2="{P[(i+1)%10][1]:.0f}" stroke="{c}" stroke-width="{w}"/>' for c,w in(('#17102a',20),('#ffd34d',11)) for i in range(10))
h=f'<svg style="position:absolute;left:0;top:0" width="1240" height="1290">{o}</svg>'
for (fn,n,e,k,dy),(x,y) in zip(N,P):
    h+=f'<div class="no" style="left:{x-88:.0f}px;top:{y-88:.0f}px"><div class="di" style="background:{mix(EL[e],"#ffffff",.6)}">{solo(fn,84,84+dy,k,168,168)}</div><span class="eb2">{ic(e,46)}</span><b>{n}</b></div>'
for i,(a,b) in enumerate(LK):
    t=math.pi*(i+.5)/5; x,y=cx+338*math.sin(t),cy+8-338*math.cos(t); h+=f'<div class="lk" style="left:{x-94:.0f}px;top:{y-34:.0f}px"><b>{a}</b><p>{b}</p></div>'
h+=f'<div class="ce">{solo(dog,150,112,1.25,320,265)}<p>강아지는 항상 함께 나가요</p></div>'
ex='''body{display:block;width:1336px;padding:44px 48px 40px}.map{position:relative;width:1240px;height:1210px;margin-top:-14px}h2{font-size:40px}h2+p{font:22px/1.5 Pre;color:#cfc6e6;margin-top:8px}
.no{position:absolute;width:176px;text-align:center}.di{width:176px;height:176px;border-radius:50%;border:5px solid #17102a;overflow:hidden;display:flex;align-items:center;justify-content:center}.no b{position:absolute;left:50%;top:158px;transform:translateX(-50%);white-space:nowrap;background:#17102a;color:#fff;border-radius:14px;padding:4px 14px;font-size:23px}.eb2{position:absolute;left:4px;top:2px}
.lk{position:absolute;width:188px;background:#ffd34d;border:4px solid #17102a;border-radius:18px;text-align:center;padding:6px 4px 8px}.lk b{font-size:23px;display:block}.lk p{font:16px Pre;margin-top:3px}
.ce{position:absolute;left:440px;top:480px;width:360px;text-align:center;color:#fff}.ce svg{display:block;margin:0 auto}.ce p{font:20px Pre;margin-top:2px;color:#cfc6e6}'''
open('link.html','w').write(f'<!doctype html><meta charset=utf-8><style>{css}{ex}</style><h2>동료 10명과 링크 스킬 10개</h2><p>노란 선으로 이어진 두 동료를 함께 데려가면, 전투 중 그 짝의 링크 스킬 카드가 나옵니다.</p><div class="map">{h}</div>')
