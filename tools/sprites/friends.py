"""강아지와 동료. (0, 0)이 몸통 가운데다.

그림체: 모양은 둥글게, 머리와 눈은 크게, 볼은 발그레하게. 뾰족한 털이나 화난 눈썹은 쓰지 않는다.
"""
import math

from draw import INK, dark, ell, lite, rr

F, LT, TIP, W = '#ecb871', '#f5d5a2', '#bd7d45', '#fffaf2'
LEAF = '#8ed67c'


def both(draw):
    """오른쪽에 그리는 것을 왼쪽에도 똑같이 그린다."""
    for f in (1, -1): draw(f)


def eyes(r, x, y, k=1.0, iris='#8a5a3a', look=0):
    """크고 반짝이는 눈. look은 눈동자가 쏠린 쪽"""
    for f in (1, -1):
        cx = -x * f + look
        r.shape(ell(cx, y, 11 * k, 13 * k), INK, flat=True)
        r.shape(ell(cx, y + 5.4 * k, 8 * k, 5.8 * k), iris, flat=True); r.shape(ell(cx, y + .8 * k, 6.4 * k, 7.4 * k), INK, flat=True)
        r.shape(ell(cx + 3.4 * k, y - 5 * k, 4.4 * k, 4.8 * k), '#ffffff', flat=True); r.shape(ell(cx - 4 * k, y + 4.5 * k, 2.1 * k, 2.2 * k), '#ffffff', flat=True)


def cheeks(r, x, y, k=1.0, color='#ff9c9c'): both(lambda f: r.shape(ell(x * f, y, 9 * k, 5.6 * k), color, flat=True, op=.75))


def smile(r, x, y, k=1.0):
    r.line(f"M{x - 8 * k},{y} C{x - 7 * k},{y + 6 * k} {x - k},{y + 6 * k} {x},{y} C{x + k},{y + 6 * k} {x + 7 * k},{y + 6 * k} {x + 8 * k},{y}", INK, 3.2)


# 강아지
def ear(r):
    """쫑긋 섰다가 접히고, 아래로 긴 털이 늘어진 귀(오른쪽)"""
    r.shape("M44,-40 C66,-52 100,-44 110,-22 C120,-4 122,14 116,27 C111,31 106,28 103,23 C105,38 101,51 92,55 C86,54 83,48 82,41 C79,52 72,59 64,58 C57,54 56,44 57,35 C48,20 44,-10 44,-40 Z", LT)
    r.line("M101,-16 C106,-4 107,6 106,15 M84,-10 C89,8 89,22 86,35 M68,-4 C70,12 69,26 65,42", '#e3b77c', 3)
    r.shape("M24,-54 C32,-76 48,-94 70,-97 C72,-101 78,-103 82,-101 C81,-98 83,-96 88,-95 C108,-88 121,-64 118,-40 C117,-31 110,-29 104,-34 C98,-26 88,-25 82,-31 C74,-24 62,-25 56,-32 C48,-32 40,-36 34,-42 Z", F)
    r.shape("M78,-97 C104,-92 119,-66 117,-40 C116,-33 110,-32 105,-37 C104,-60 96,-82 78,-97 Z", TIP, flat=True)
    r.shape("M44,-56 C50,-70 60,-78 72,-78 C80,-70 84,-58 84,-46 C72,-42 54,-44 44,-56 Z", '#f7c9a0', flat=True, op=.8)


def mouth(r, mood):
    if mood == 'worry': r.line("M-9,33 C-5,27 5,27 9,33", INK, 3.6); return
    if mood == 'nap': smile(r, 0, 22, .9); return
    deep = 10 if mood == 'joy' else 0
    r.shape(f"M-{13 + deep * .4},24 C-8,28 -2,27 0,22 C2,27 8,28 {13 + deep * .4},24 C{15 + deep * .4},{38 + deep} 8,{44 + deep} 0,{44 + deep} C-8,{44 + deep} -{15 + deep * .4},{38 + deep} -{13 + deep * .4},24 Z", '#8a3a52', flat=True)
    r.shape(f"M-{8 + deep * .2},{37 + deep * .8} C-6,{31 + deep * .5} 6,{31 + deep * .5} {8 + deep * .2},{37 + deep * .8} C6,{43 + deep} -6,{43 + deep} -{8 + deep * .2},{37 + deep * .8} Z", '#ff94a0', flat=True)
    r.line("M-17,22 C-11,29 -2,28 0,20 C2,28 11,29 17,22", INK, 3.6)


def head(r, mood='grin'):
    size, droop = (.84, 28) if mood == 'nap' else (1, 0)  # 잘 때는 귀가 옆으로 처진다
    for f in (1, -1): r.push(fx=f); r.push(34, -44, size, droop); r.push(-34, 44); ear(r); r.pop(); r.pop(); r.pop()
    chin = 9 if mood == 'joy' else 0
    r.shape(f"M0,-62 C40,-62 68,-40 70,-4 C72,32 44,{50 + chin} 0,{50 + chin} C-44,{50 + chin} -72,32 -70,-4 C-68,-40 -40,-62 0,-62 Z", F)
    r.shape(f"M-7,-59 C-6,-40 -5,-26 -13,-12 C-30,-2 -38,14 -33,29 C-28,44 -12,{47.5 + chin} 0,{47.5 + chin} C12,{47.5 + chin} 28,44 33,29 C38,14 30,-2 13,-12 C5,-26 6,-40 7,-59 C2,-60 -2,-60 -7,-59 Z", W, flat=True)
    if mood == 'worry': both(lambda f: r.line(f"M{42 * f},-25 C{36 * f},-30 {28 * f},-32 {21 * f},-33", TIP, 5))
    else: both(lambda f: r.shape(ell(30 * f, -29, 8, 4.6), LT, flat=True))
    if mood == 'nap': both(lambda f: r.line(f"M{24 * f},0 C{29 * f},9 {41 * f},9 {46 * f},0", INK, 4.6))
    elif mood == 'joy': both(lambda f: r.line(f"M{22 * f},5 C{27 * f},-10 {43 * f},-10 {48 * f},5", INK, 5.4))
    elif mood == 'worry':
        both(lambda f: r.shape(ell(35 * f, 0, 15.5, 17.5), '#ffffff', sw=4)); eyes(r, 35, 0, 1.0, '#8a5532', look=5)
    else: eyes(r, 35, 0, 1.3, '#8a5532')
    cheeks(r, 53, 24); mouth(r, mood)
    r.shape("M-10,11 C-10,5 10,5 10,11 C10,17 4,21 0,21 C-4,21 -10,17 -10,11 Z", INK, flat=True); r.shape(ell(-3, 9.5, 3.4, 1.8), '#ffffff', flat=True, op=.8)


def toes(r, x, y): r.line(f"M{x - 4.5},{y + 1} L{x - 4.5},{y + 5} M{x + 4.5},{y + 1} L{x + 4.5},{y + 5}", '#d3bcc6', 2.6)


def body(r):
    r.shape("M-26,104 C-56,114 -92,104 -96,80 C-108,74 -108,58 -96,56 C-96,42 -78,38 -70,48 C-58,46 -52,58 -58,66 C-60,76 -46,82 -26,78 Z", W)
    r.shape("M-34,60 C-50,84 -50,110 -32,116 C-14,122 14,122 32,116 C50,110 50,84 34,60 Z", W); r.shape("M34,62 C48,84 49,108 33,115 C20,108 22,82 34,62 Z", F, flat=True)
    for x in (-18, 18): r.shape(ell(x, 117, 16, 10), W); toes(r, x, 117)


# 목에 두른 것과 총은 gear.py에서 따로 그려 위에 겹친다
def dog(r, mood='grin'):
    r.push(0, -6, .92)
    r.shadow(0, 124, 62, 11); body(r)
    r.shape("M26,82 C42,78 62,80 80,86 C90,91 85,105 74,104 C56,102 40,102 28,100 Z", W)
    r.push(0, 14); head(r, mood); r.pop()
    r.pop()


def dog_paw(r): r.push(-37, 92, 1, 14); r.shape(ell(0, 0, 12, 17), W); r.pop()


def dog_joy(r):
    r.shadow(0, 124, 62, 11)
    for d in ("M-116,92 C-124,80 -126,66 -121,52", "M-130,84 C-136,74 -137,66 -134,57"): r.line(d, '#ffd34d', 5)
    body(r); r.push(0, 8); head(r, 'joy'); r.pop()


def dog_nap(r):
    r.shadow(0, 74, 112, 13)
    r.shape("M44,-10 C40,-40 30,-58 36,-78 C32,-94 44,-106 56,-102 C66,-116 86,-110 86,-96 C100,-92 100,-76 90,-70 C92,-58 84,-50 78,-50 C80,-34 80,-20 76,-4 Z", W)
    r.shape("M-90,64 C-106,14 -60,-40 0,-40 C60,-40 106,14 90,64 Z", W); r.shape("M22,-38 C62,-32 94,8 92,46 C70,40 36,6 22,-38 Z", F, flat=True)
    r.push(0, 20); head(r, 'nap'); r.pop()
    for x in (-34, 34): r.shape(rr(x - 21, 54, 42, 24, 12), W); toes(r, x, 64)


# 동료
def cat(r):
    G = '#9aa3bb'; r.shadow(0, 70, 36, 8)
    r.shape("M20,58 C50,60 62,38 54,18 C52,8 40,10 41,20 C43,34 34,42 18,42 Z", G); r.shape("M-26,30 C-34,50 -30,70 0,70 C30,70 34,50 26,30 Z", G); r.shape(ell(0, 55, 15, 13), W, flat=True)
    for x in (-12, 12): r.shape(ell(x, 68, 10, 6.5), W)
    for f in (1, -1): r.push(fx=f); r.shape("M-48,-8 C-52,-30 -50,-46 -44,-52 C-36,-54 -22,-46 -12,-36 Z", G); r.shape("M-41,-22 C-43,-34 -42,-42 -40,-43 C-34,-42 -27,-37 -21,-32 Z", '#f9b3ba', flat=True); r.pop()
    r.shape("M0,-42 C36,-42 56,-24 57,2 C57,28 34,40 0,40 C-34,40 -57,28 -57,2 C-56,-24 -36,-42 0,-42 Z", G)
    for x in (-11, 0, 11): r.line(f"M{x},-38 L{x * .85},-27", '#6d7793', 5)
    r.shape("M0,8 C14,8 24,16 22,26 C20,35 10,38 0,38 C-10,38 -20,35 -22,26 C-24,16 -14,8 0,8 Z", W, flat=True)
    eyes(r, 27, 2, 1.18, '#ffd24a'); cheeks(r, 42, 18, .9); r.shape("M-5,13 C-3,11 3,11 5,13 C4,17 2,19 0,19 C-2,19 -4,17 -5,13 Z", '#f0728f', flat=True); smile(r, 0, 22, .9)
    both(lambda f: r.line(f"M{49 * f},10 L{64 * f},7 M{49 * f},17 L{63 * f},19", INK, 2.3))


def owl(r):
    B = '#8a84ea'; r.shadow(0, 72, 42, 9)
    both(lambda f: r.shape(ell(15 * f, 70, 11, 6.5), '#ffb95c'))
    r.shape("M0,-36 C36,-36 52,-10 52,22 C52,54 34,68 0,68 C-34,68 -52,54 -52,22 C-52,-10 -36,-36 0,-36 Z", B); r.shape(ell(0, 46, 30, 22), '#ece9ff', flat=True)
    both(lambda f: r.shape(ell(21 * f, 3, 23, 23), W, flat=True))
    eyes(r, 21, 4, 1.24, '#9a7bf0'); cheeks(r, 39, 23, .8); r.shape("M-7,15 C-4,11 4,11 7,15 C6,22 3,26 0,26 C-3,26 -6,22 -7,15 Z", '#ffb03b', sw=3.6)
    r.shape("M-27,-26 C-27,-44 27,-44 27,-26 C12,-32 -12,-32 -27,-26 Z", '#433f78'); r.shape("M0,-63 C6,-62 42,-50 46,-47 C42,-43 6,-32 0,-31 C-6,-32 -42,-43 -46,-47 C-42,-50 -6,-62 0,-63 Z", '#5a55a0')
    r.line("M2,-47 C18,-45 34,-42 36,-38 L36,-24", '#ffd34d', 4); r.shape(ell(36, -21, 5, 7), '#ffd34d', flat=True)
    r.shape("M-27,39 C-14,37 -5,39 0,44 C5,39 14,37 27,39 L27,61 C14,59 5,61 0,66 C-5,61 -14,59 -27,61 Z", '#5cc6d6'); r.shape("M-22,37 C-12,35 -4,37 0,42 C4,37 12,35 22,37 L22,55 C12,53 4,55 0,60 C-4,55 -12,53 -22,55 Z", W, flat=True); r.line("M0,43 L0,58", '#cdbd9f', 2.4)
    both(lambda f: r.shape(f"M{48 * f},18 C{62 * f},32 {58 * f},56 {38 * f},60 C{24 * f},62 {22 * f},50 {31 * f},46 C{39 * f},42 {44 * f},32 {48 * f},18 Z", dark(B, .08)))


def chick(r):
    Y = '#ffd95c'; r.shadow(0, 58, 38, 8)
    for x in (-13, 13): r.line(f"M{x},48 L{x},57 M{x - 7},59 L{x},56 L{x + 7},59", '#ee8a3c', 4.6)
    r.shape("M2,-76 C6,-62 24,-58 18,-36 L-16,-36 C-24,-52 -8,-58 2,-76 Z", '#ff7d4d'); r.shape("M1,-58 C4,-52 11,-48 8,-37 L-8,-37 C-10,-46 -3,-50 1,-58 Z", '#ffd24a', flat=True)
    r.shape("M0,-42 C32,-42 50,-20 52,10 C53,38 34,50 0,50 C-34,50 -53,38 -52,10 C-50,-20 -32,-42 0,-42 Z", Y); r.shape(ell(0, 36, 27, 12), '#fff0b0', flat=True)
    both(lambda f: r.shape(f"M{47 * f},10 C{62 * f},10 {66 * f},26 {56 * f},32 C{48 * f},34 {42 * f},28 {43 * f},20 Z", dark(Y, .06)))
    eyes(r, 24, 0, 1.12); cheeks(r, 37, 16); both(lambda f: r.line(f"M{31 * f},-22 C{27 * f},-25 {22 * f},-24 {18 * f},-21", INK, 3.6))
    r.shape("M-8,11 C-5,7 5,7 8,11 C6,17 3,20 0,20 C-3,20 -6,17 -8,11 Z", '#ff9a3c', sw=3.4)


def sprout(r, x, y):
    r.shape(f"M{x + 1},{y} c-7,-19 -29,-17 -31,-5 c10,12 22,12 31,5 Z", LEAF, sw=4); r.shape(f"M{x + 1},{y} c7,-19 29,-17 31,-5 c-10,12 -22,12 -31,5 Z", LEAF, sw=4)


def mole(r):
    B = '#a27a60'; r.shadow(0, 76, 44, 8)
    r.shape("M0,-46 C30,-46 46,-24 47,6 L47,40 L-47,40 L-47,6 C-46,-24 -30,-46 0,-46 Z", B); r.line("M0,-46 C-1,-52 -1,-54 0,-58", '#5db55c', 6); sprout(r, 0, -57)
    r.shape(ell(0, 14, 24, 16), '#f3d6bf', flat=True); both(lambda f: r.shape(ell(25 * f, -6, 14.5, 16.5), '#c49a7e', flat=True))
    eyes(r, 25, -6, 1.04, '#b07a52'); cheeks(r, 37, 12, .9); r.shape(ell(0, 5, 10, 7.4), '#ff8fa0', sw=3.6); r.shape(ell(-3, 2.5, 3, 1.8), '#ffffff', flat=True, op=.8); smile(r, 0, 16, .8)
    r.shape("M-41,38 C-20,40 20,40 41,38 L33,74 C31,79 -31,79 -33,74 Z", '#e07a4e'); r.shape(rr(-49, 27, 98, 16, 8), '#f29468')
    both(lambda f: r.shape(ell(27 * f, 27, 11, 9), '#f3d6bf'))


def bird(r):
    B = '#b9835c'
    r.shape("M24,4 C36,-4 48,-4 52,2 C52,10 42,16 28,16 Z", dark(B, .16)); r.shape("M0,-30 C22,-30 34,-14 34,4 C34,24 20,32 0,32 C-20,32 -34,24 -34,4 C-34,-14 -22,-30 0,-30 Z", B)
    r.shape("M0,-6 C16,-12 30,-4 28,12 C26,26 12,30 0,30 C-12,30 -26,26 -28,12 C-30,-4 -16,-12 0,-6 Z", '#fff4e2', flat=True)
    eyes(r, 13, 0, .72); cheeks(r, 22, 11, .62); r.shape("M-5,6 C-3,3 3,3 5,6 C4,10 2,12 0,12 C-2,12 -4,10 -5,6 Z", '#ffb03b', sw=2.8)


def sparrow(r):
    r.shadow(0, 62, 50, 8)
    for x, y, k in ((0, -30, .9), (-28, 25, .96), (28, 26, .96)): r.push(x, y, k, 0, -1 if x < 0 else 1); bird(r); r.pop()
    r.push(0, -58, .62); sprout(r, 0, 2); r.pop()


def worm(r):
    L = '#a5dd84'; r.shadow(0, 72, 56, 8)
    for x, y, a in ((40, 34, 16), (28, 14, 20)): r.shape(ell(x, y, a, a), L)
    both(lambda f: (r.line(f"M{15 * f},-52 C{16 * f},-60 {19 * f},-65 {23 * f},-69", INK, 4.6), r.shape(ell(24 * f, -71, 6.5, 6.5), '#ffd34d', sw=4)))
    r.shape("M0,-58 C30,-58 46,-40 46,-16 C46,10 28,24 0,24 C-28,24 -46,10 -46,-16 C-46,-40 -30,-58 0,-58 Z", L)
    both(lambda f: r.shape(ell(19 * f, -16, 17.5, 17.5), '#ffffff', sw=4)); eyes(r, 18.5, -15, 1.0, '#5aa85a'); r.line("M-3,-17 C-1,-19 1,-19 3,-17", INK, 4); cheeks(r, 36, 4, .8); smile(r, 0, 5, .85)
    r.shape("M-60,30 C-40,26 -14,30 0,40 C14,30 40,26 60,30 L60,60 C40,58 14,62 0,74 C-14,62 -40,58 -60,60 Z", '#5db55c'); r.shape("M-54,25 C-36,20 -12,26 0,36 C12,26 36,20 54,25 L54,53 C36,49 12,55 0,66 C-12,55 -36,49 -54,53 Z", W)
    r.line("M0,38 L0,63 M-42,33 C-32,31 -22,33 -14,37 M-42,42 C-32,40 -22,42 -14,46 M42,33 C32,31 22,33 14,37 M42,42 C32,40 22,42 14,46", '#d8c8a8', 3)


def raccoon(r):
    G = '#aaa0b0'; D = '#6b5c78'; r.shadow(0, 72, 42, 8)
    r.shape("M22,62 C54,70 74,46 66,22 C62,8 46,10 46,24 C46,38 36,44 20,42 Z", G); r.line("M50,27 L65,28 M45,42 L60,50", D, 7)
    r.shape("M-27,34 C-34,54 -28,72 0,72 C28,72 34,54 27,34 Z", G)
    both(lambda f: (r.shape(ell(-37 * f, -34, 15, 15), G), r.shape(ell(-37 * f, -32, 8, 8), '#f4b6bf', flat=True)))
    r.shape("M0,-44 C36,-44 57,-26 58,2 C58,28 34,40 0,40 C-34,40 -58,28 -58,2 C-57,-26 -36,-44 0,-44 Z", G)
    for f in (1, -1): r.push(fx=f); r.shape("M-55,10 C-52,-12 -34,-20 -20,-16 C-8,-12 -8,8 -16,18 C-28,28 -48,26 -55,10 Z", D, flat=True); r.shape("M-44,-18 C-36,-28 -22,-28 -14,-20 C-24,-24 -34,-23 -44,-18 Z", W, flat=True); r.pop()
    r.shape(ell(0, 22, 18, 13), W, flat=True); both(lambda f: r.shape(ell(-27 * f, 3, 14.6, 16.4), '#ffffff', flat=True))
    eyes(r, 27, 4, 1.05); cheeks(r, 45, 22, .8); r.shape(ell(0, 15, 6.6, 4.8), INK, flat=True); smile(r, 0, 22, .85)
    r.shape("M-28,52 L28,52 L23,76 C20,79 -20,79 -23,76 Z", '#6db6f5')
    for x, y, k in ((-16, 50, 9), (0, 47, 11), (16, 50, 9)): r.shape(ell(x, y, k, k), '#eefaff', sw=3)
    both(lambda f: r.shape(ell(30 * f, 58, 9, 8.4), G))


def gorilla(r):
    G = '#756f92'; S = '#f0cfbd'; r.shadow(0, 78, 54, 9)
    r.shape("M0,18 C34,18 46,40 46,56 C46,74 28,80 0,80 C-28,80 -46,74 -46,56 C-46,40 -34,18 0,18 Z", G); r.shape(ell(0, 62, 24, 15), lite(G, .3), flat=True)
    both(lambda f: (r.shape(f"M{38 * f},24 C{62 * f},28 {70 * f},56 {62 * f},70 C{54 * f},80 {38 * f},76 {37 * f},64 C{36 * f},52 {32 * f},36 {38 * f},24 Z", G), r.shape(ell(51 * f, -4, 11, 12), S)))
    r.shape("M0,-50 C34,-50 52,-32 53,-6 C54,22 32,36 0,36 C-32,36 -54,22 -53,-6 C-52,-32 -34,-50 0,-50 Z", G)
    r.shape("M0,-14 C8,-26 42,-26 42,0 C42,22 22,31 0,31 C-22,31 -42,22 -42,0 C-42,-26 -8,-26 0,-14 Z", S, flat=True)
    r.shape("M-50,-20 C-46,-62 46,-62 50,-20 C28,-32 -28,-32 -50,-20 Z", '#5b9bec'); r.shape("M-34,-28 C-14,-36 14,-36 34,-28 C40,-24 40,-18 36,-16 C14,-25 -14,-25 -36,-16 C-40,-18 -40,-24 -34,-28 Z", '#3b7dd8')
    eyes(r, 21, 1, 1.05); cheeks(r, 33, 17, .8); both(lambda f: r.shape(ell(3.4 * f, 13, 2, 1.6), '#9a6a5c', flat=True)); smile(r, 0, 19, .85)
    r.line("M-20,36 L0,54 L20,36", '#e5484d', 4); r.shape(ell(0, 57, 9, 8.4), '#ffd34d', sw=4)


def turtle(r):
    S, G = '#c98a50', '#aadd80'; r.shadow(0, 64, 50, 8)
    r.shape("M0,-34 C40,-34 62,-8 61,24 C60,50 40,56 0,56 C-40,56 -60,50 -61,24 C-62,-8 -40,-34 0,-34 Z", S)
    both(lambda f: r.line(f"M{57 * f},6 C{50 * f},8 {44 * f},10 {38 * f},12 M{59 * f},32 C{52 * f},32 {46 * f},31 {38 * f},30", dark(S, .28), 3.4))
    both(lambda f: (r.shape(ell(19 * f, 52, 12, 10), G), r.shape(f"M{7 * f},64 C{6 * f},54 {12 * f},51 {20 * f},52 C{30 * f},51 {37 * f},55 {36 * f},64 Z", W), r.line(f"M{26 * f},56 L{22 * f},60", '#e5484d', 3)))
    r.shape("M-37,20 C-37,0 37,0 37,20 C38,46 24,56 0,56 C-24,56 -38,46 -37,20 Z", '#fbe6b4'); r.line("M-34,36 C-12,41 12,41 34,36", '#e3c07e', 3.2)
    both(lambda f: r.shape(f"M{35 * f},16 C{50 * f},14 {62 * f},26 {57 * f},37 C{52 * f},45 {41 * f},38 {37 * f},31 C{34 * f},26 {31 * f},20 {35 * f},16 Z", G))
    r.shape("M40,-36 C48,-46 58,-48 62,-42 C60,-37 57,-34 54,-32 C60,-30 62,-25 60,-20 C52,-20 46,-24 40,-28 Z", '#f0686c')
    r.shape("M0,-62 C30,-62 47,-46 47,-22 C47,4 28,14 0,14 C-28,14 -47,4 -47,-22 C-47,-46 -30,-62 0,-62 Z", G)
    r.shape("M-44,-40 C-22,-50 22,-50 44,-40 C46,-36 47,-32 47,-28 C22,-38 -22,-38 -47,-28 C-47,-32 -46,-36 -44,-40 Z", '#f0686c')
    eyes(r, 22, -16, 1.08, '#6a8a3a'); cheeks(r, 36, 0, .8); smile(r, 0, -3, .9)


def vacuum(r):
    r.shadow(0, 40, 60, 12)
    both(lambda f: r.line(f"M{46 * f},24 L{70 * f},34 M{46 * f},24 L{66 * f},18 M{46 * f},24 L{62 * f},44", '#ffc46a', 4.4))
    r.line("M30,-34 C32,-44 36,-50 42,-55", '#8f9db8', 4.6); r.shape(ell(44, -58, 8, 8), '#ff7d8a')
    r.shape("M-60,-2 C-60,-50 60,-50 60,-2 L60,12 C60,54 -60,54 -60,12 Z", '#b4c0d4'); r.shape("M0,-42 C38,-42 60,-26 60,-4 C60,20 38,33 0,33 C-38,33 -60,20 -60,-4 C-60,-26 -38,-42 0,-42 Z", '#f8fafe')
    r.shape("M0,-28 C30,-28 45,-20 45,-3 C45,14 30,22 0,22 C-30,22 -45,14 -45,-3 C-45,-20 -30,-28 0,-28 Z", '#33406a')
    for x in (-20, 20): r.shape(ell(x, -5, 8.5, 11), '#7df5e6', flat=True); r.shape(ell(x + 2.6, -9, 3, 3.6), '#ffffff', flat=True)
    both(lambda f: r.shape(ell(33 * f, 8, 6, 3.6), '#ff94a8', flat=True, op=.9)); r.line("M-6,6 C-3,11 3,11 6,6", '#7df5e6', 3.4)


def fox(r):
    O = '#f79a50'; r.shadow(0, 74, 46, 8)
    r.shape("M20,62 C58,74 80,42 70,10 C66,-4 62,-12 56,-20 C54,-10 48,-4 44,6 C38,24 42,34 18,40 Z", O); r.shape("M56,-20 C70,-4 78,18 72,36 C66,30 58,30 54,22 C48,26 44,18 44,8 C48,-2 54,-10 56,-20 Z", '#ffdf70', flat=True)
    r.shape("M-26,32 C-33,54 -28,74 0,74 C28,74 33,54 26,32 Z", O); r.shape(ell(0, 57, 16, 15), W, flat=True)
    for f in (1, -1): r.push(fx=f); r.shape("M-50,-8 C-56,-34 -54,-56 -47,-64 C-38,-64 -20,-50 -10,-38 Z", O); r.shape("M-43,-24 C-46,-40 -45,-51 -43,-53 C-37,-51 -27,-43 -20,-36 Z", '#7a4450', flat=True); r.pop()
    r.shape("M0,-44 C36,-44 57,-26 58,0 C58,26 32,38 0,38 C-32,38 -58,26 -58,0 C-57,-26 -36,-44 0,-44 Z", O)
    both(lambda f: r.shape(f"M{56 * f},6 C{44 * f},2 {30 * f},8 {18 * f},10 C{10 * f},11 {4 * f},8 0,4 L0,36 C{32 * f},36 {54 * f},26 {56 * f},6 Z", W, flat=True))
    eyes(r, 27, 0, 1.16); cheeks(r, 43, 18, .9); r.shape(ell(0, 13, 6.6, 5), INK, flat=True); smile(r, 0, 21, .9)
    both(lambda f: r.shape(ell(14 * f, 71, 10, 6.5), '#7a4450'))
    r.line("M-24,58 L-56,36", INK, 9); r.line("M-24,58 L-56,36", '#c98a55', 4); r.push(-59, 31, 1, -34); r.shape(rr(-12, -13, 24, 23, 9), W); r.pop(); r.shape(ell(-25, 57, 9, 8.6), O)


def parrot(r):
    G = '#c8cfde'; Y = '#ffe272'; r.shadow(0, 76, 40, 8)
    r.shape("M-11,58 C-14,72 -18,81 -14,84 C-6,84 6,84 14,84 C18,81 14,72 11,58 Z", dark(G, .14)); r.shape("M0,12 C26,12 36,30 36,46 C36,66 22,74 0,74 C-22,74 -36,66 -36,46 C-36,30 -26,12 0,12 Z", G)
    both(lambda f: (r.shape(f"M{34 * f},26 C{50 * f},36 {48 * f},58 {32 * f},64 C{26 * f},52 {26 * f},38 {34 * f},26 Z", W), r.shape(ell(11 * f, 73, 10, 6), '#f5b09c')))
    for x, k, t in ((-7, .74, -30), (6, .78, 26), (0, .95, -4)): r.push(x, -50, k, t); r.shape("M-9,6 C-15,-14 -11,-32 1,-40 C13,-30 13,-12 9,6 Z", Y); r.pop()
    r.shape("M0,-58 C30,-58 47,-42 48,-18 C48,8 28,20 0,20 C-28,20 -48,8 -48,-18 C-47,-42 -30,-58 0,-58 Z", Y)
    both(lambda f: r.shape(ell(33 * f, -3, 9.5, 8), '#ff9c5c', flat=True)); eyes(r, 20, -18, 1.1)
    r.shape("M-8,-10 C-6,-16 6,-16 8,-10 C8,-2 4,4 0,5 C-4,4 -8,-2 -8,-10 Z", '#a79cb4', sw=3.8)
    r.line("M-48,-20 C-48,-74 48,-74 48,-20", INK, 11); r.line("M-48,-20 C-48,-74 48,-74 48,-20", '#f0686c', 5); both(lambda f: r.shape(rr(50 * f - 8, -33, 16, 29, 8), '#f0686c'))
    r.shape(rr(-27, 30, 54, 33, 10), '#8f70dc'); r.shape(ell(-12, 46, 10, 10), W, sw=4); r.shape(ell(-12, 46, 3.6, 3.6), INK, flat=True); r.line("M6,40 L19,40 M6,47 L19,47", Y, 3.4)
    for x in (8, 17): r.shape(ell(x, 55, 3, 3), Y, flat=True)


def hedgehog(r):
    S, C = '#8f6c57', '#f9e2c2'; r.shadow(0, 72, 52, 9)
    n = 15; at = lambda t, k: (k * math.sin(2 * math.pi * t / n), 6 - k * math.cos(2 * math.pi * t / n) * .96)
    r.shape('M%.1f,%.1f ' % at(0, 60) + ' '.join('Q%.1f,%.1f %.1f,%.1f' % (*at(i + .5, 84), *at(i + 1, 60)) for i in range(n)) + ' Z', S)
    for x, y in ((-30, -38), (-12, -48), (8, -44), (-44, -20), (44, -18)): r.line(f"M{x - 4},{y} L{x},{y - 8} L{x + 4},{y}", lite(S, .3), 3)
    r.shape("M0,-14 C32,-14 50,6 50,32 C50,58 30,70 0,70 C-30,70 -50,58 -50,32 C-50,6 -32,-14 0,-14 Z", C)
    both(lambda f: (r.shape(ell(-34 * f, -7, 10, 10), C), r.shape(ell(-34 * f, -6, 5, 5), '#f6b3a6', flat=True), r.shape(ell(-16 * f, 68, 11, 6.5), dark(C, .1))))
    eyes(r, 22, 21, 1.1); cheeks(r, 36, 37); r.shape(ell(0, 31, 6.6, 5), INK, flat=True); smile(r, 0, 38, .9)
    r.push(26, -42, .9)
    for i in range(6): a = math.pi * i / 3; r.shape(ell(11 * math.sin(a), -11 * math.cos(a), 8.4, 8.4), '#ff94c0', sw=3.5)
    r.shape(ell(0, 0, 7.6, 7.6), '#ffe27a', sw=3.2); r.pop()


def squirrel(r):
    B = '#c07c50'; T = '#dca570'; C = '#fdecd6'; r.shadow(4, 74, 50, 8)
    r.shape("M14,64 C72,72 92,18 72,-22 C58,-52 22,-52 20,-26 C20,-12 36,-10 40,-20 C50,-2 40,28 14,38 Z", T); r.line("M34,52 C62,44 68,8 54,-20", dark(T, .16), 4)
    r.shape("M-34,32 C-41,54 -36,74 -8,74 C20,74 25,54 18,32 Z", B)
    for f in (1, -1): r.push(-8, 0, 1, 0, f); r.shape("M-40,-18 C-46,-38 -43,-52 -37,-58 C-28,-57 -16,-48 -9,-38 Z", B); r.shape("M-34,-30 C-36,-40 -35,-47 -34,-48 C-29,-46 -23,-41 -19,-36 Z", '#f6b3a6', flat=True); r.pop()
    r.shape("M-8,-44 C26,-44 44,-28 45,-4 C45,20 24,32 -8,32 C-40,32 -61,20 -61,-4 C-60,-28 -42,-44 -8,-44 Z", B)
    both(lambda f: r.shape(ell(-8 + 17 * f, 14, 19, 14), C, flat=True)); r.push(-8, 0); eyes(r, 25, -6, 1.1); cheeks(r, 39, 12, .9); r.shape(ell(0, 4, 6, 4.6), INK, flat=True)
    r.shape("M-4.5,15 L4.5,15 L4,22 C2,24 -2,24 -4,22 Z", '#ffffff', sw=2.8); smile(r, 0, 11, .85); r.pop()
    both(lambda f: r.shape(ell(-8 + 14 * f, 72, 11, 6.5), dark(B, .08)))
    r.shape("M-25,50 C-25,66 -13,73 -8,75 C-3,73 9,66 9,50 Z", '#f2c574'); r.shape("M-28,51 C-28,38 12,38 12,51 C4,54 -20,54 -28,51 Z", '#7d543f')
    both(lambda f: r.shape(ell(-8 + 23 * f, 57, 8.4, 8.4), B)); r.shape("M-6,-42 C-14,-62 -38,-62 -42,-50 C-30,-38 -16,-36 -6,-42 Z", LEAF, sw=4)


def duck(r):
    r.shadow(0, 72, 58, 9)
    both(lambda f: r.shape(ell(-17 * f, 69, 13, 6.5), '#ffab5c')); r.shape(ell(0, 42, 42, 28), W)
    ring = "M-62,42 C-62,24 62,24 62,42 C62,68 -62,68 -62,42 Z"
    r.shape(ring, '#6db6f5')
    for x in (-42, 0, 42): r.shape(f"M{x - 9},{33 if x else 29} l18,0 l-2,{22 if x else 32} l-14,0 Z", W, flat=True)
    r.line(ring, INK, 5)
    r.shape("M0,-54 C34,-54 53,-34 54,-8 C54,20 32,34 0,34 C-32,34 -54,20 -54,-8 C-53,-34 -34,-54 0,-54 Z", W)
    eyes(r, 27, -6, 1.16); cheeks(r, 42, 12, .9); r.shape("M-15,9 C-11,3 11,3 15,9 C17,18 8,22 0,22 C-8,22 -17,18 -15,9 Z", '#ffab5c', sw=4); r.line("M-12,12 C-5,16 5,16 12,12", INK, 2.8)
    r.shape("M-46,-30 C-44,-74 44,-74 46,-30 Z", '#a5def8'); r.shape(rr(-52, -38, 104, 14, 7), '#eefaff')
    for x, y in ((-20, -48), (3, -56), (25, -47)): r.shape(ell(x, y, 4.6, 4.6), '#ffffff', flat=True)
    for x, y, k in ((-62, -46, 9), (62, -56, 11), (68, -30, 6)): r.shape(ell(x, y, k, k), '#eefaff', sw=3.4); r.shape(ell(x - k * .3, y - k * .3, k * .25, k * .25), '#ffffff', flat=True)
