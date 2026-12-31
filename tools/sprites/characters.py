"""게임에 나오는 캐릭터와 배경. (0, 0)이 몸통 가운데다."""
import math

from draw import INK, Vec, dark, ell, lite, mix, rr

F,LT,TIP,W='#ecb871','#f5d5a2','#bd7d45','#fffaf2'
PINK='#f58a94'
CREAM='#fffaf0'

def ears(r):
    for f in(1,-1):
        r.push(fx=f)
        r.shape("M-40,-42 C-66,-48 -90,-24 -90,4 L-101,26 L-88,24 L-94,48 L-79,40 L-78,62 L-65,48 L-55,58 C-44,34 -38,2 -36,-20 Z",LT)
        r.line("M-78,-4 C-80,10 -80,20 -83,30 M-64,2 C-64,18 -65,28 -68,38",'#d9a860',3)
        r.pop()

def eartops(r):
    for f in(1,-1):
        r.push(fx=f); r.push(-38,-34,1.0,-13); r.push(38,34)
        r.shape("M-28,-50 L-37,-70 L-44,-62 L-52,-84 L-60,-74 L-73,-90 C-98,-88 -114,-66 -107,-44 C-98,-37 -90,-42 -82,-34 C-72,-25 -58,-22 -46,-22 Z",F)
        r.shape("M-73,-90 C-98,-88 -114,-66 -107,-44 C-100,-38 -93,-41 -86,-37 C-92,-56 -86,-76 -73,-90 Z",TIP,flat=True)
        r.line("M-73,-88 C-86,-76 -92,-56 -86,-38",INK,3.4); r.line("M-46,-56 C-52,-48 -58,-42 -64,-34",'#c98f4e',3)
        r.pop(); r.pop(); r.pop()

def face(r,mood='grin'):
    if mood in('grin','joy'): r.shape("M-31,20 C-34,52 -18,76 0,76 C18,76 34,52 31,20 Z",W)
    r.shape("M-60,-10 C-62,-46 -36,-61 0,-61 C36,-61 62,-46 60,-10 C58,16 44,30 30,40 C18,48 -18,48 -30,40 C-44,30 -58,16 -60,-10 Z",F)
    for f in(1,-1): r.push(fx=f); r.shape("M-54,8 C-50,24 -40,32 -31,37 C-30,26 -32,18 -36,12 C-42,14 -50,12 -54,8 Z",LT,flat=True); r.shape(ell(-27,-24,9,5),LT,flat=True); r.pop()
    r.shape("M-5.5,-59 C-6,-46 -2,-38 -2,-26 C-2.5,-14 -6,-6 -13,0 C-25,8 -33,18 -31,30 C-28,42 -14,46 0,46 C14,46 28,42 31,30 C33,18 25,8 13,0 C6,-6 2,-14 2,-26 C2,-38 6,-46 5.5,-59 Z",W,flat=True)
    if mood in('grin','joy'):
        r.shape("M-26,24 C-16,31 -6,31 0,27 C6,31 16,31 26,24 C29,46 16,68 0,68 C-16,68 -29,46 -26,24 Z",'#5b2140',flat=True)
        d=13 if mood=='joy' else 0
        r.shape(f"M-13,46 C-10,38 10,38 13,46 C15,54 14,{60+d} 11,{66+d} C7,{73+d} -7,{73+d} -11,{66+d} C-14,{60+d} -15,54 -13,46 Z",PINK,sw=3.4); r.line(f"M0,48 L0,{60+d}",'#d4606e',3)
        r.line("M-30,20 C-21,32 -6,33 0,24 C6,33 21,32 30,20",INK,4.2)
    elif mood=='sly': r.line("M-13,33 C-5,27 6,27 14,34",INK,4)
    for f in(1,-1):
        x=-28*f
        if mood=='nap': r.line(f"M{x-11},-1 C{x-6},7 {x+6},7 {x+11},-1",INK,5); continue
        if mood=='sly':
            r.shape(ell(x,-1,13,13.5),INK,flat=True); r.shape(ell(x-1.5,-1,10,10.5),'#ffffff',flat=True); r.shape(ell(x+4,-1,7.5,9.5),'#5e3a22',flat=True); r.shape(ell(x+4.5,-1,4.6,6.6),INK,flat=True); r.shape(ell(x+6.5,-5,2.6,2.9),'#ffffff',flat=True); r.line(f"M{x-12},{-16-3*f} L{x+12},{-16+3*f}",TIP,4.5)
            continue
        r.shape(ell(x,-1,13,14),INK,flat=True); r.shape(ell(x,1,9.5,10.5),'#6e4528',flat=True); r.shape(ell(x,0,7,8.5),INK,flat=True)
        r.shape(ell(x+4,-6,4.2,4.8),'#ffffff',flat=True); r.shape(ell(x-4,5,2,2.2),'#ffffff',flat=True)
    r.shape("M-12,13 C-12,6 12,6 12,13 C12,20 5,25 0,25 C-5,25 -12,20 -12,13 Z",INK,flat=True); r.shape(ell(-3.5,11,4,2.1),'#ffffff',flat=True,op=.75)

def head(r,mood='grin'): ears(r); eartops(r); face(r,mood)

def tail(r):
    r.shape("M-20,108 C-58,122 -98,112 -110,88 L-124,86 L-116,74 L-130,62 L-114,56 L-118,40 L-103,44 C-90,46 -92,66 -80,78 C-66,90 -44,86 -24,80 Z",W)
    r.shape("M-22,107 C-34,111 -46,113 -57,112 C-60,102 -58,92 -52,86 C-42,86 -32,83 -24,80 Z",F,flat=True)

def toes(r,x,y): r.line(f"M{x-5},{y+1} L{x-5},{y+7} M{x+5},{y+1} L{x+5},{y+7}",'#b9a4b4',2.8)

def torso(r):
    r.shape("M-36,64 C-46,96 -42,120 -20,122 L22,122 C44,120 48,96 36,64 Z",W)
    r.shape("M36,66 C47,92 46,116 26,121 C14,108 20,82 36,66 Z",F,flat=True)
    r.line("M-10,104 L-6,110 L0,104 L6,110 L10,104",'#d8c6cf',3)
    for x in(-19,19): r.shape(ell(x,121,17,11),W); toes(r,x,121)

def pistol(r):
    r.shape(rr(-12,4,15,26,5),'#3b7dd8'); r.shape(rr(24,-9,36,17,5),'#ffd34d'); r.shape(rr(-20,-13,48,25,8),'#ff7a3d'); r.shape(rr(56,-13,11,25,4),'#ff7a3d')
    for p in((-8,-4),(-8,3),(14,-4),(14,3)): r.shape(ell(*p,4.4,4.2),'#ffffff',flat=True)
    r.shape(rr(-8,-3.4,22,6.4,2),'#ffffff',flat=True)

def shotgun(r,stock=True):
    if stock: r.shape("M-44,2 L-14,-8 L-10,12 L-40,28 Z",'#5fb7c4')
    r.shape(rr(-6,8,13,18,5),'#5fb7c4'); r.shape(rr(16,-16,46,13,5),'#ffd34d'); r.shape(rr(16,-3,46,13,5),'#ffd34d'); r.shape(rr(-18,-17,40,28,8),'#ef7f92'); r.shape(rr(58,-19,9,32,4),'#ef7f92')
    r.shape(ell(1,-3,8,8),'#a8642f',flat=True)
    for p in((-2,-5),(3,-1)): r.shape(ell(*p,1.6,1.6),'#5d3517',flat=True)

# 목에 두른 것과 총은 gear.py에서 따로 그려 위에 겹친다
def dog(r,mood='grin'):
    r.push(0,-6,.92)
    r.shadow(0,128,62,13); tail(r); torso(r)
    r.shape("M26,80 C42,74 62,78 82,86 C92,92 86,108 74,106 C56,104 40,104 28,102 Z",W)
    r.push(0,11 if mood=='sly' else 0); head(r,mood); r.pop()
    r.pop()

def dog_paw(r): r.push(-37,92,1,14); r.shape(ell(0,0,12,17),W); r.pop()

def dog_joy(r):
    r.shadow(0,128,62,13)
    for d in("M-134,96 C-142,82 -144,66 -138,50","M-148,88 C-154,76 -155,66 -152,56"): r.line(d,'#ffd34d',5)
    tail(r); torso(r); head(r,'joy')

def dog_nap(r):
    r.shadow(0,74,120,14)
    r.shape("M52,-20 C70,-60 60,-86 78,-104 L82,-92 L96,-104 L98,-88 L114,-90 L108,-74 L120,-64 L106,-56 C104,-34 96,-14 84,-2 Z",W)
    r.shape("M-92,62 C-108,10 -60,-46 0,-46 C60,-46 108,10 92,62 Z",W); r.shape("M20,-44 C62,-38 96,2 95,44 C70,40 34,2 20,-44 Z",F,flat=True)
    r.push(0,22,1.0); head(r,'nap'); r.pop()
    for x in(-44,44): r.shape(rr(x-25,50,50,28,14),W); r.line(f"M{x-8},64 L{x-8},74 M{x+8},64 L{x+8},74",'#b9a4b4',3)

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

def gorilla(r):
    G='#5d5876'; r.shadow(0,78,56,10)
    r.shape(ell(0,46,44,36),G)
    for f in(1,-1): r.push(fx=f); r.shape(ell(-50,46,17,30),G); r.shape(ell(-42,0,11,12),'#d9b3a2'); r.pop()
    r.shape(ell(0,-6,44,42),G); r.shape("M-32,-8 C-32,-24 -6,-24 0,-14 C6,-24 32,-24 32,-8 C38,28 -38,28 -32,-8 Z",'#e8c4b2',flat=True)
    r.shape("M-44,-20 C-40,-58 40,-58 44,-20 C20,-30 -20,-30 -44,-20 Z",'#3b7dd8'); r.shape("M-30,-26 C-10,-32 10,-32 30,-26 L36,-14 C10,-22 -10,-22 -36,-14 Z",'#2f63ad')
    for f in(1,-1): r.shape(ell(-14*f,-4,5.5,7),INK,flat=True); r.shape(ell(-14*f+2,-7,2.2,2.6),'#ffffff',flat=True)
    r.line("M-12,12 C-6,18 6,18 12,12",INK,3.4); r.line("M-20,28 L0,46 L20,28",'#e5484d',4); r.shape(ell(0,50,9,8),'#ffd34d')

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

def vacuum(r):
    r.shadow(0,40,62,14)
    for f in(1,-1): r.push(fx=f); r.line("M-44,24 L-70,34 M-44,24 L-66,18 M-44,24 L-62,44",'#ffb03b',4); r.pop()
    r.shape("M-58,0 C-58,-44 58,-44 58,0 L58,14 C58,54 -58,54 -58,14 Z",'#9aa8bd'); r.shape(ell(0,-3,58,34),'#f3f6fb')
    r.shape(rr(-37,-20,74,34,16),'#26304f')
    for x in(-15,15): r.shape(ell(x,-4,6,8.5),'#63f0e0',flat=True)
    r.line("M-6,6 C-3,9.5 3,9.5 6,6",'#63f0e0',3)
    r.line("M34,-28 L42,-54",'#7685a0',4); r.shape(ell(43,-57,7,7),'#ff5d6c')

def star(n, R, k, y=0, lo=0.0, hi=1.0):
    """뾰족한 별 모양. lo~hi는 한 바퀴 중 뾰족한 부분"""
    pts = []
    for i in range(n * 2):
        a = math.pi * i / n; t = i / (n * 2)
        q = R if i % 2 == 0 and lo <= t <= hi else R * k
        pts.append(f"{q * math.sin(a):.1f},{y - q * math.cos(a):.1f}")
    return 'M' + ' L'.join(pts) + ' Z'


def look(r, x, y, k=1.0):
    for f in (1, -1): r.shape(ell(-x * f, y, 5.5 * k, 7 * k), INK, flat=True); r.shape(ell(-x * f + 2 * k, y - 3 * k, 2.2 * k, 2.6 * k), '#ffffff', flat=True)


# 새 동료
def fox(r):
    O = '#f08a3c'; r.shadow(0, 74, 46, 9)
    r.shape("M22,58 C66,68 84,26 62,-10 C58,2 52,4 50,-8 C40,8 48,30 20,36 Z", O); r.shape("M62,-10 C74,10 74,28 62,40 C58,28 50,26 50,10 C50,2 50,-2 50,-8 C52,4 58,2 62,-10 Z", '#ffd34d', flat=True)
    r.shape(ell(0, 44, 30, 28), O); r.shape(ell(0, 50, 18, 20), CREAM, flat=True)
    for f in (1, -1): r.push(fx=f); r.shape("M-46,-14 L-50,-66 L-10,-42 Z", O); r.shape("M-39,-24 L-42,-52 L-20,-39 Z", '#5b3340', flat=True); r.pop()
    r.shape("M-52,-6 C-52,-46 52,-46 52,-6 C50,16 26,32 0,34 C-26,32 -50,16 -52,-6 Z", O)
    for f in (1, -1): r.shape(f"M{-50 * f},0 C{-34 * f},-4 {-14 * f},4 0,14 L0,32 C{-24 * f},30 {-46 * f},16 {-50 * f},0 Z", CREAM, flat=True)
    look(r, 20, -5, 1.1); r.shape(ell(0, 13, 6, 4.6), INK, flat=True); r.line("M-8,21 C-4,25 -1,24 0,20 C1,24 4,25 8,21", INK, 3)
    for f in (1, -1): r.shape(ell(16 * f, 70, 10, 7), '#5b3340')
    r.line("M-22,54 L-62,20", INK, 9); r.line("M-22,54 L-62,20", '#b5763c', 4); r.push(-62, 18, 1, -40); r.shape(rr(-11, -13, 22, 24, 7), '#fffaf0'); r.pop(); r.shape(ell(-24, 52, 9, 9), O)


def parrot(r):
    G = '#b9c0d0'; Y = '#ffdf5e'; r.shadow(0, 76, 40, 9)
    r.shape("M-12,52 L-20,86 L0,78 L20,86 L12,52 Z", dark(G, .2))
    r.shape(ell(0, 28, 35, 42), G)
    for f in (1, -1): r.push(fx=f); r.shape("M-32,8 C-50,22 -48,52 -30,60 C-24,44 -24,24 -32,8 Z", '#fffaf0'); r.shape(ell(-11, 70, 10, 6), '#f0a08c'); r.pop()
    for x, k, t in ((-6, .8, -26), (4, .84, 20), (0, 1, -4)): r.push(x, -46, k, t); r.shape("M-8,6 C-14,-18 -10,-38 2,-46 C12,-34 12,-14 8,6 Z", Y); r.pop()
    r.shape(ell(0, -18, 38, 34), Y)
    for f in (1, -1): r.shape(ell(-24 * f, -7, 9, 8), '#f28a4a', flat=True)
    look(r, 16, -21); r.shape("M-10,-14 C-8,-22 8,-22 10,-14 C10,-4 4,4 0,6 C-4,4 -10,-4 -10,-14 Z", '#8a7f96', sw=4)
    r.line("M-39,-20 C-40,-66 40,-66 39,-20", INK, 11); r.line("M-39,-20 C-40,-66 40,-66 39,-20", '#e5484d', 5)
    for f in (1, -1): r.shape(rr(-47 if f > 0 else 33, -32, 14, 28, 6), '#e5484d')
    r.shape(rr(-30, 26, 60, 36, 9), '#7a5ac8'); r.shape(ell(-13, 44, 11, 11), CREAM, sw=4); r.shape(ell(-13, 44, 4, 4), INK, flat=True); r.line("M6,37 L22,37 M6,44 L22,44", Y, 3.4); r.shape(ell(9, 53, 3.4, 3.4), Y, flat=True); r.shape(ell(19, 53, 3.4, 3.4), Y, flat=True)


def hedgehog(r):
    S = '#7d5b47'; F = '#f3d9b4'; r.shadow(0, 72, 54, 10)
    r.shape(star(15, 74, .76, 6), S); r.shape(star(13, 52, .72, 0), lite(S, .22), flat=True)
    r.shape(ell(0, 28, 44, 42), F)
    for f in (1, -1): r.shape(ell(-31 * f, -6, 10, 10), F); r.shape(ell(-31 * f, -5, 5, 5), '#e8a98f', flat=True); r.shape(ell(-17 * f, 66, 11, 7), dark(F, .12)); r.shape(ell(-27 * f, 31, 7, 4.6), '#f39a8b', flat=True)
    look(r, 16, 17); r.shape(ell(0, 28, 8, 6.4), INK, flat=True); r.line("M-8,40 C-4,45 4,45 8,40", INK, 3)
    r.push(24, -46)
    for i in range(6): a = math.pi * i / 3; r.shape(ell(11 * math.sin(a), -11 * math.cos(a), 8, 8), '#f77fb0', sw=3.5)
    r.shape(ell(0, 0, 8, 8), '#ffd34d', sw=3.5); r.pop()


def squirrel(r):
    B = '#a8643c'; T = '#c98a55'; r.shadow(4, 74, 50, 9)
    r.shape("M14,62 C70,70 90,14 66,-28 C52,-56 14,-56 14,-28 C14,-12 34,-12 36,-24 C50,-4 38,28 14,34 Z", T); r.line("M30,50 C62,44 66,4 50,-26", dark(T, .2), 4)
    r.shape(ell(-8, 44, 28, 29), B); r.shape(ell(-10, 50, 17, 20), '#fbe6cc', flat=True)
    for f in (1, -1): r.push(-8, 0, 1, 0, f); r.shape("M-32,-24 L-36,-60 L-8,-40 Z", B); r.pop()
    r.shape(ell(-8, -8, 42, 36), B)
    for f in (1, -1): r.shape(ell(-8 - 18 * f, 9, 18, 14), '#fbe6cc', flat=True)
    r.push(-8, 0); look(r, 18, -12); r.shape(ell(0, 0, 6, 4.6), INK, flat=True); r.shape("M-5,9 L5,9 L4,18 L-4,18 Z", '#ffffff', sw=3); r.pop()
    for f in (1, -1): r.shape(ell(-8 - 14 * f, 71, 11, 7), dark(B, .1))
    r.shape("M-28,38 C-28,66 -8,72 -8,72 C-8,72 12,66 12,38 Z", '#d9a04c'); r.shape("M-32,40 C-32,20 16,20 16,40 Z", '#6f4a34'); r.line("M-8,24 L-6,16", INK, 5)
    for f in (1, -1): r.shape(ell(-8 - 23 * f, 48, 8, 8), B)
    r.shape("M-8,-42 C-26,-66 -44,-58 -46,-46 C-32,-38 -20,-38 -8,-42 Z", '#7cc96a', sw=4)


def duck(r):
    W = '#fffaf0'; r.shadow(0, 72, 58, 10)
    for f in (1, -1): r.shape(ell(-18 * f, 68, 13, 7), '#ff9a3c')
    r.shape(ell(0, 34, 42, 32), W)
    r.shape("M-62,36 C-62,16 62,16 62,36 C62,64 -62,64 -62,36 Z", '#4fa3ee')
    for x in (-42, 0, 42): r.shape(f"M{x - 9},{25 if x else 21} l18,0 l-2,{34 if x else 37} l-14,0 Z", W, flat=True)
    r.line("M-62,36 C-62,16 62,16 62,36 C62,64 -62,64 -62,36 Z", INK, 5)
    r.shape(ell(0, -18, 43, 41), W)
    look(r, 22, -20, 1.15); r.shape("M-19,-6 C-16,-15 16,-15 19,-6 C22,8 -22,8 -19,-6 Z", '#ff9a3c'); r.line("M-17,-3 C-6,1 6,1 17,-3", INK, 3)
    for f in (1, -1): r.shape(ell(-32 * f, -5, 6, 4.4), '#ffb5ac', flat=True)
    r.shape("M-38,-40 C-38,-76 38,-76 38,-40 Z", '#8fd3f5'); r.shape(rr(-43, -46, 86, 13, 6), '#e8f8ff')
    for x, y in ((-18, -54), (3, -61), (22, -53)): r.shape(ell(x, y, 4.4, 4.4), '#ffffff', flat=True)
    for x, y, k in ((-58, -44, 9), (58, -56, 12), (66, -32, 6)): r.shape(ell(x, y, k, k), '#e8f8ff', sw=3.4); r.shape(ell(x - k * .3, y - k * .3, k * .25, k * .25), '#ffffff', flat=True)

# 적은 속성마다 색이 다르다: (몸, 밝은 무늬, 강조)
PALETTE = {
    'water': ('#7fc0f7', '#e4f5ff', '#2f7fd0'),
    'fire': ('#f58a5c', '#ffe27a', '#c93a2b'),
    'earth': ('#c9a27a', '#f1dfc6', '#8a5f3c'),
    'wood': ('#8bd07f', '#e9f8c9', '#3f8f4a'),
    'electric': ('#fbdc6a', '#ffffff', '#e0982a'),
}

def blanket(r,B,P,C):
    r.shadow(0,66,54,11)
    r.shape("M-60,50 C-66,-10 -52,-68 0,-68 C52,-68 66,-10 60,50 C52,40 44,62 31,52 C19,42 11,64 -2,54 C-14,44 -24,64 -35,52 C-45,42 -52,60 -60,50 Z",B)
    for x,y in((-38,22),(40,14),(-30,-40),(6,38),(36,-30)): r.shape(f"M{x},{y-9} L{x+7},{y} L{x},{y+9} L{x-7},{y} Z",P,flat=True)
    r.shape("M-44,-44 C-20,-74 22,-74 46,-42 C62,-60 76,-46 74,-26 C66,-34 58,-30 48,-32 C20,-50 -18,-50 -44,-34 Z",C); r.shape(ell(74,-22,10,10),'#fffaf0')
    for x in(-20,20): r.shape(ell(x,-8,13,13),'#fffaf0'); r.shape(ell(x,-3,6,7),INK,flat=True); r.shape(f"M{x-14},-9 C{x-13},-27 {x+13},-27 {x+14},-9 Z",dark(B,.2))
    r.shape(ell(0,20,10,12),'#5b2b55'); r.shape("M10,24 C16,34 14,42 9,42 C4,42 3,34 10,24 Z",'#e8fbff',flat=True)

def dust(r,B,P,C):
    P=mix(B,'#8d7f9f',.35); r.shadow(0,34,28,7); n=11; q=[]
    for i in range(n*2):
        a=math.pi*i/n; R=37 if i%2==0 else 26; q.append((R*math.sin(a),-R*math.cos(a)))
    d=''
    for i in range(0,n*2,2):
        a,b,c=q[i],q[i+1],q[(i+2)%(n*2)]
        d+=(f"M{a[0]:.2f},{a[1]:.2f} " if i==0 else '')+f"C{a[0]*.85+b[0]*.15:.2f},{a[1]*.85+b[1]*.15:.2f} {b[0]*.9:.2f},{b[1]*.9:.2f} {b[0]:.2f},{b[1]:.2f} C{b[0]*.95:.2f},{b[1]*.95:.2f} {c[0]*.8:.2f},{c[1]*.8:.2f} {c[0]:.2f},{c[1]:.2f} "
    r.shape(d+'Z',P)
    for f in(1,-1): r.shape(ell(-10*f,0,8,9),'#fffaf0',flat=True); r.shape(ell(-8*f,2,4,5),INK,flat=True); r.line(f"M{-19*f},-13 L{-4*f},-6",INK,4)
    r.line("M-7,16 L-3,13 L0,16 L3,13 L7,16",INK,3)

def ramen(r,B,P,C):
    r.shadow(0,60,40,10)
    r.line("M12,-40 L40,-84 M22,-38 L54,-78",'#b5763c',6)
    for x,y,a in((-24,-36,17),(0,-42,19),(24,-36,17)): r.shape(ell(x,y,a,14),'#ffd86b')
    r.line("M-34,-34 C-28,-46 -18,-46 -14,-34 M-10,-40 C-4,-52 8,-52 12,-40",'#d99a2b',3)
    r.shape("M-44,-26 L44,-26 L33,58 L-33,58 Z",C); r.shape("M-41,-6 L41,-6 L36,32 L-36,32 Z",'#fff4e2',flat=True); r.shape(rr(-49,-34,98,15,7),'#fffaf0')
    for f in(1,-1): r.shape(ell(-16*f,4,7,8),INK,flat=True); r.shape(ell(-16*f+2,1,2.4,2.8),'#ffffff',flat=True); r.line(f"M{-28*f},-9 L{-8*f},-2",INK,5)
    r.shape("M-19,16 C-14,30 14,30 19,16 Z",'#5b1f38',flat=True); r.shape("M-13,16 L-7,23 L-1,16 Z",'#ffffff',flat=True); r.shape("M1,16 L7,23 L13,16 Z",'#ffffff',flat=True)

def bug(r,B,P,C):
    r.shadow(0,56,30,7)
    for f in(1,-1): r.push(fx=f); r.push(-34,-8,1,24); r.shape(ell(-16,0,24,13),'#eef6ff'); r.pop(); r.line("M-9,-36 C-12,-50 -20,-54 -26,-54",INK,4); r.shape(ell(-28,-54,4.5,4.5),C,sw=3.5); r.pop()
    r.shape(ell(0,38,10,9),C)
    r.shape("M-31,24 C-30,-8 -26,-40 0,-40 C26,-40 30,-8 31,24 L40,36 L-40,36 Z",B)
    r.line("M-29,24 L29,24",dark(B,.3),3.4)
    for f in(1,-1): r.shape(ell(-12*f,-6,8,9),'#fffaf0',flat=True); r.shape(ell(-10*f,-4,4.4,5.4),INK,flat=True); r.line(f"M{-23*f},-20 L{-5*f},-13",INK,4.4)
    r.line("M-9,13 C-5,8 5,8 9,13",INK,3.4)
    r.shape(ell(27,-33,14,14),'#e5484d',sw=4); r.line("M27,-40 L27,-33",'#ffffff',4.4); r.line("M27,-26.500 L27,-26",'#ffffff',4.4)

def alarm(r,B,P,C):
    r.shadow(0,82,62,12)
    for f in(1,-1):
        r.push(fx=f); r.line("M-34,54 L-46,76",INK,13); r.line("M-34,54 L-46,76",C,5)
        r.push(-40,-62,1,-36); r.shape("M-28,8 C-28,-26 28,-26 28,8 Z",C); r.line("M0,-18 L0,-25",INK,6); r.pop(); r.pop()
    r.line("M0,-62 L0,-78",INK,7); r.shape(ell(0,-82,11,8),P)
    r.shape(ell(0,0,68,66),B); r.shape(ell(0,2,52,50),'#fffaf0')
    for i in range(12):
        a=math.pi*i/6; k=36 if i%3==0 else 40; r.line(f"M{k*math.sin(a):.1f},{2-k*math.cos(a):.1f} L{44*math.sin(a):.1f},{2-44*math.cos(a):.1f}",mix(C,'#fffaf0',.35),3.4)
    for x in(-19,19): r.shape(ell(x,-6,12,11),'#ffffff',sw=4); r.shape(ell(x,-1,5.500,6),INK,flat=True); r.shape(f"M{x-13},-5 C{x-13},-23 {x+13},-23 {x+13},-5 Z",mix(B,'#ffffff',.25),sw=4)
    r.shape(ell(0,24,12,14),'#5b2b55',sw=4); r.shape(ell(0,31,7,5),'#f58a94',flat=True)
    for x in(-33,33): r.shape(ell(x,13,7,4.500),'#f8b4ac',flat=True)

def king(r,B,P,C):
    r.shadow(0,84,96,13)
    r.shape("M-94,76 C-112,0 -74,-66 0,-66 C74,-66 112,0 94,76 C80,62 64,90 47,76 C32,62 16,90 0,76 C-16,62 -32,90 -47,76 C-64,90 -80,62 -94,76 Z",B)
    for d in("M-78,-8 L-30,40 M-40,-46 L44,38 M10,-56 L82,16 M78,-8 L30,40 M40,-46 L-44,38 M-10,-56 L-82,16",): r.line(d,mix(B,P,.55),4)
    r.shape("M-58,-34 C-40,-62 40,-62 58,-34 C62,6 44,30 0,30 C-44,30 -62,6 -58,-34 Z",mix(B,'#fffaf0',.72))
    r.shape("M-44,-50 L-50,-94 L-24,-76 L0,-104 L24,-76 L50,-94 L44,-50 C20,-60 -20,-60 -44,-50 Z",'#ffc93d')
    for x,y in((-50,-95),(0,-105),(50,-95)): r.shape(ell(x,y,6.500,6.500),'#e5484d',sw=4)
    for f in(1,-1): x=-24*f; r.shape(ell(x,-16,13,12),'#ffffff',sw=4); r.shape(ell(x+2*f,-12,6,7),INK,flat=True); r.shape(f"M{x-14},-16 C{x-14},-34 {x+14},-34 {x+14},-16 L{x-14*f},-20 Z",mix(B,'#fffaf0',.4),sw=4); r.shape(ell(-42*f,2,8,5),'#f39a8b',flat=True)
    r.line("M-15,10 C-6,19 8,19 17,7",INK,4.4); r.shape("M7,14 L13,12 L12,20 Z",'#ffffff',sw=2.6)

def bedroom(r,h=460,rugy=205):
    woods=['#d9a56f','#d19a63','#deae7a']
    for i in range(7): r.shape(f"M{i*60},0 L{i*60+60},0 L{i*60+60},{h} L{i*60},{h} Z",woods[i%3],flat=True); r.line(f"M{i*60},0 L{i*60},{h}",'#b57f4c',3)
    for i,y in enumerate((150,380,270,340,90,300,240)): r.line(f"M{i*60},{y} L{i*60+60},{y}",'#b57f4c',3)
    if rugy is None: return
    r.shape(ell(210,rugy,180,96),'#7fb8a4'); r.shape(ell(210,rugy,154,78),'#a5d3bf',flat=True); r.shape(ell(210,rugy,116,56),'#8cc4ae',flat=True)

# 아이템과 택배 상자. 가운데가 (0, 0)
def item_pistol(r): r.push(-16,6,1.25,-22); pistol(r); r.pop()

def item_shotgun(r): r.push(-12,8,1.08,-22); shotgun(r); r.pop()

def item_scarf(r,c='#e5484d',check=False):
    r.shape("M-46,-26 C-20,-10 20,-10 46,-26 L42,-6 L4,40 L-4,40 L-42,-6 Z",c)
    if check:
        for x,y in((-20,-4),(0,4),(20,-4),(-10,12),(10,12),(0,24)): r.shape(f"M{x},{y-7} L{x+7},{y} L{x},{y+7} L{x-7},{y} Z",'#fffaf0',flat=True)
    r.shape(rr(-50,-34,100,15,7),dark(c,.12))

def item_check_scarf(r): item_scarf(r,'#38a3a5',True)

def item_ball(r):
    for i in range(10): a=math.pi*i/5; r.shape(ell(34*math.sin(a),-34*math.cos(a),8,8),'#f6c52f',sw=4)
    r.shape(ell(0,0,34,34),'#f6c52f'); r.shape(ell(-9,-3,3.6,5),INK,flat=True); r.shape(ell(9,-3,3.6,5),INK,flat=True); r.line("M-7,9 C-3,14 3,14 7,9",INK,3)

def item_doll(r):
    B='#c9a0d8'; r.shape(ell(0,22,24,22),B)
    for f in(1,-1): r.push(fx=f); r.shape(ell(-22,-32,11,12),B); r.shape(ell(-24,16,9,14),B); r.shape(ell(-13,42,11,8),B); r.pop()
    r.shape(ell(0,-12,30,26),B); r.shape(ell(0,-3,13,9),'#fffaf0',flat=True); r.shape(ell(0,-7,5,3.6),INK,flat=True)
    r.line("M-16,-20 L-8,-12 M-8,-20 L-16,-12",INK,3.6); r.shape(ell(12,-16,4,5),INK,flat=True); r.line("M-6,20 L6,28 M-4,28 L4,20",'#7d5a8c',3)

def parcel(r):
    r.shadow(0,74,86,14)
    r.shape("M-62,-22 L0,-40 L62,-22 L0,-2 Z",'#6b4226')
    for x,y,k in((-26,-62,1),(22,-74,1.3),(4,-44,.8),(48,-50,.8)): r.push(x,y,k); r.shape("M0,-14 L4,-4 L14,0 L4,4 L0,14 L-4,4 L-14,0 L-4,-4 Z",'#ffe45c',sw=4); r.pop()
    r.shape("M-62,-22 L0,-2 L0,74 L-62,50 Z",'#d79a55'); r.shape("M62,-22 L0,-2 L0,74 L62,50 Z",'#e8b36f')
    r.shape("M-62,-22 L0,-2 L-26,18 L-90,-6 Z",'#efc182'); r.shape("M62,-22 L0,-2 L26,18 L90,-6 Z",'#f6cd92')
    r.push(33,38); r.shape(ell(0,6,11,9),'#a8642f',flat=True)
    for x,y in((-12,-5),(-4,-11),(5,-11),(13,-5)): r.shape(ell(x,y,4.4,5.4),'#a8642f',flat=True)
    r.pop()
