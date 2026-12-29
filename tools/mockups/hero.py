from chars import *
F,LT,TIP,W='#ecb871','#f5d5a2','#bd7d45','#fffaf2'
PINK='#f58a94'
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
def scarf(r):
    r.shape("M-39,62 C-22,86 22,86 39,62 L38,78 C18,98 -18,98 -38,78 Z",'#e5484d'); r.shape("M-14,86 L-30,112 L5,107 Z",'#e5484d')
def torso(r):
    r.shape("M-36,64 C-46,96 -42,120 -20,122 L22,122 C44,120 48,96 36,64 Z",W)
    r.shape("M36,66 C47,92 46,116 26,121 C14,108 20,82 36,66 Z",F,flat=True)
    r.line("M-10,104 L-6,110 L0,104 L6,110 L10,104",'#d8c6cf',3)
    for x in(-19,19): r.shape(ell(x,121,17,11),W); toes(r,x,121)
def dog(r,flash=True,mood='grin',gun=True):
    r.push(0,-6,.92)
    r.shadow(0,128,62,13); tail(r); torso(r)
    if gun: r.shape("M26,80 C42,74 62,78 82,86 C92,92 86,108 74,106 C56,104 40,104 28,102 Z",W)
    head(r,mood); scarf(r)
    r.push(-37,92,1,14); r.shape(ell(0,0,12,17),W); r.pop()
    if gun:
        r.push(70,74,1.24,-50); r.shape(rr(-12,4,15,26,5),'#3b7dd8'); r.shape(rr(24,-9,36,17,5),'#ffd34d'); r.shape(rr(-20,-13,48,25,8),'#ff7a3d'); r.shape(rr(56,-13,11,25,4),'#ff7a3d')
        for p in((-8,-4),(-8,3),(14,-4),(14,3)): r.shape(ell(*p,4.4,4.2),'#ffffff',flat=True)
        r.shape(rr(-8,-3.4,22,6.4,2),'#ffffff',flat=True)
        if flash: r.push(84,0,.9,50); r.shape("M0,-20 L5,-6 L20,-4 L8,5 L12,20 L0,11 L-12,20 L-8,5 L-20,-4 L-5,-6 Z",'#ffe45c',sw=4); r.pop()
        r.pop(); r.shape(ell(84,93,13,12),W); r.line("M80,97 L81,103 M88,96 L90,102",'#b9a4b4',2.8)
    r.pop()
def dog_joy(r):
    r.shadow(0,128,62,13)
    for d in("M-134,96 C-142,82 -144,66 -138,50","M-148,88 C-154,76 -155,66 -152,56"): r.line(d,'#ffd34d',5)
    tail(r); torso(r); head(r,'joy'); scarf(r)
    r.push(-37,92,1,14); r.shape(ell(0,0,12,17),W); r.pop()
    r.push(60,84,1,44); r.shape(rr(-12,-34,24,56,12),W); r.pop(); r.shape(ell(83,60,16,15),W); r.line("M80,50 L83,56 M90,53 L90,60",'#b9a4b4',2.8)
def dog_nap(r):
    r.shadow(0,74,120,14)
    r.shape("M52,-20 C70,-60 60,-86 78,-104 L82,-92 L96,-104 L98,-88 L114,-90 L108,-74 L120,-64 L106,-56 C104,-34 96,-14 84,-2 Z",W)
    r.shape("M-92,62 C-108,10 -60,-46 0,-46 C60,-46 108,10 92,62 Z",W); r.shape("M20,-44 C62,-38 96,2 95,44 C70,40 34,2 20,-44 Z",F,flat=True)
    r.push(0,22,1.0); head(r,'nap'); r.pop()
    for x in(-44,44): r.shape(rr(x-25,50,50,28,14),W); r.line(f"M{x-8},64 L{x-8},74 M{x+8},64 L{x+8},74",'#b9a4b4',3)
def dog_sly(r):
    r.shadow(0,128,62,13); tail(r); torso(r)
    r.push(0,2,1,-8); head(r,'sly'); r.pop(); scarf(r)
    for f in(1,-1): r.push(37*f,92,1,14*-f+0); r.shape(ell(0,0,12,17),W); r.pop()
