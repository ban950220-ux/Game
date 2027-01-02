"""침실의 적과 배경, 처음부터 있던 아이템. (0, 0)이 몸통 가운데다. 강아지와 동료는 friends.py에 있다."""
import math

from draw import INK, dark, ell, mix, rr

def pistol(r):
    r.shape(rr(-12,4,15,26,5),'#3b7dd8'); r.shape(rr(24,-9,36,17,5),'#ffd34d'); r.shape(rr(-20,-13,48,25,8),'#ff7a3d'); r.shape(rr(56,-13,11,25,4),'#ff7a3d')
    for p in((-8,-4),(-8,3),(14,-4),(14,3)): r.shape(ell(*p,4.4,4.2),'#ffffff',flat=True)
    r.shape(rr(-8,-3.4,22,6.4,2),'#ffffff',flat=True)

def shotgun(r,stock=True):
    if stock: r.shape("M-44,2 L-14,-8 L-10,12 L-40,28 Z",'#5fb7c4')
    r.shape(rr(-6,8,13,18,5),'#5fb7c4'); r.shape(rr(16,-16,46,13,5),'#ffd34d'); r.shape(rr(16,-3,46,13,5),'#ffd34d'); r.shape(rr(-18,-17,40,28,8),'#ef7f92'); r.shape(rr(58,-19,9,32,4),'#ef7f92')
    r.shape(ell(1,-3,8,8),'#a8642f',flat=True)
    for p in((-2,-5),(3,-1)): r.shape(ell(*p,1.6,1.6),'#5d3517',flat=True)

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
