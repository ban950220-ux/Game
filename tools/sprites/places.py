"""주방부터 현관까지: 적, 보스, 방. 적 함수는 모두 (r, 몸 색, 무늬 색, 소품 색)을 받는다."""
import math

from draw import INK, dark, ell, mix, rr

CREAM = '#fffaf0'


def eyes(r, x, y, k=1.0, lid=None):
    """졸린 눈. lid를 주면 눈꺼풀이 반쯤 내려온다."""
    for f in (1, -1):
        r.push(x * f, y, k)
        r.shape(ell(0, 0, 11, 11), '#ffffff', sw=4); r.shape(ell(0, 3, 5, 6), INK, flat=True)
        if lid: r.shape("M-12,1 C-12,-16 12,-16 12,1 Z", lid, sw=4)
        r.pop()


def plate(r, x, y, w, color, tilt=0):
    r.push(x, y, 1, tilt); r.shape(ell(0, 0, w, w * .26), color); r.shape(ell(0, -2, w * .62, w * .13), mix(color, '#ffffff', .5), flat=True); r.pop()


# 주방의 적
def dishes(r, B, P, C):
    r.shadow(0, 62, 50, 10)
    plate(r, 0, 52, 50, P); plate(r, 3, 40, 44, mix(B, '#ffffff', .25))
    r.shape("M-44,-12 L44,-12 C44,22 26,38 0,38 C-26,38 -44,22 -44,-12 Z", B)
    r.shape("M-30,-12 C-30,2 -24,4 -22,-2 C-20,10 -10,8 -10,-12 Z", dark(C, .25), flat=True)
    r.shape(rr(-49, -20, 98, 13, 6), CREAM)
    r.line("M20,-20 L38,-62", '#b9c3d6', 6); r.shape("M30,-60 L46,-54 L46,-76 C44,-80 36,-82 32,-78 Z", '#dfe6f2', sw=4)
    plate(r, -8, -28, 34, P, -8)
    r.shape(rr(-30, -62, 34, 30, 8), C); r.shape("M4,-54 C16,-56 16,-38 4,-40 L4,-45 C9,-45 9,-50 4,-49 Z", C, sw=4)
    eyes(r, 17, 8, .82, dark(B, .15)); r.line("M-9,26 C-4,21 4,21 9,26", INK, 3.6)


def saucer(r, B, P, C):
    """설거지 탑이 갈라져 나온 접시. 테두리로 굴러다닌다"""
    r.shadow(0, 40, 26, 6)
    r.shape(ell(0, 0, 38, 38), B); r.shape(ell(0, -1, 25, 25), mix(B, '#ffffff', .55), sw=3.5)
    for i in range(8): a = math.pi * i / 4 + .2; r.shape(ell(31.5 * math.sin(a), -31.5 * math.cos(a), 3, 3), P, flat=True)
    for f in (1, -1): r.shape(ell(-9 * f, -4, 5.4, 6.4), INK, flat=True); r.shape(ell(-10.5 * f, -6.5, 1.8, 2), '#ffffff', flat=True)
    r.line("M-6,8 C-2,12 3,12 6,8", INK, 3.4); r.shape("M22,-37 L30,-30 L36,-22 L27,-23 Z", '#ffffff', sw=3.5)


def delivery(r, B, P, C):
    r.shadow(0, 60, 40, 8)
    for x, d in ((-16, -8), (16, 8)): r.line(f"M{x},36 L{x + d},54", INK, 8); r.shape(ell(x + d * 1.3, 57, 11, 6), C, sw=4)
    r.line("M-13,-38 C-13,-60 13,-60 13,-38", dark(B, .3), 6)
    r.shape("M-34,-40 L-26,-33 L-17,-40 L-8,-33 L0,-40 L8,-33 L17,-40 L26,-33 L34,-40 L39,40 L-39,40 Z", B)
    r.push(-18, -50, 1, -24); r.line("M0,-4 L0,-16", INK, 10); r.line("M0,-4 L0,-16", CREAM, 4); r.shape(ell(0, 6, 11, 14), '#c9793a', sw=4); r.pop()
    r.shape("M-34,-40 L-26,-33 L-17,-40 L-8,-33 L0,-40 L8,-33 L17,-40 L26,-33 L34,-40 L36,-14 L-36,-14 Z", B, flat=True); r.line("M-34,-40 L-26,-33 L-17,-40 L-8,-33 L0,-40 L8,-33 L17,-40 L26,-33 L34,-40", INK, 5)
    r.shape("M14,-44 L32,-48 L34,-18 L30,-22 L26,-17 L22,-21 L17,-16 Z", '#ffffff', sw=4); r.line("M19,-38 L28,-40 M19,-31 L29,-33", '#a7a3b8', 2.6)
    for f in (1, -1): r.shape(ell(-14 * f, -4, 8, 9), CREAM, flat=True); r.shape(ell(-13 * f, -1, 4.6, 5.6), INK, flat=True); r.line(f"M{-25 * f},-20 L{-6 * f},-12", INK, 5)
    r.line("M-9,18 C-4,12 5,12 9,17", INK, 4)
    r.line("M-34,28 L34,28", P, 5)


# 거실의 적
def couch(r, B, P, C, cushion=True):
    r.shadow(0, 62, 54, 10)
    for f in (1, -1): r.shape(ell(-20 * f, 56, 13, 8), dark(B, .15))
    r.shape("M-42,12 C-48,-34 -26,-66 4,-64 C36,-62 48,-28 42,14 C38,48 -36,50 -42,12 Z", B)
    for x, y in ((-24, -38), (24, -46), (30, -18)): r.shape(ell(x, y, 4, 3), dark(B, .25), flat=True)
    eyes(r, 16, -20, .95, mix(B, '#ffffff', .3) if cushion else None)
    if not cushion:
        r.shape(ell(0, 4, 6.5, 8), '#5b2b55', sw=3.5); r.shape(ell(0, 32, 21, 17), mix(B, '#fffaf0', .45), flat=True); r.line("M0,30 L0,35", dark(B, .25), 4)
        for f in (1, -1): r.line(f"M{-42 * f},-60 L{-49 * f},-68 M{-52 * f},-46 L{-61 * f},-50", INK, 4); r.shape(ell(-44 * f, 14, 11, 13), B)
        return
    r.line("M-8,0 C-3,5 4,4 8,-2", INK, 3.6)
    r.push(0, 30, 1, -5); r.shape("M-48,-18 C-20,-24 20,-24 48,-18 C54,-4 54,12 48,24 C20,30 -20,30 -48,24 C-54,12 -54,-4 -48,-18 Z", C)
    for x in (-24, 0, 24): r.shape(f"M{x},-7 L{x + 9},3 L{x},13 L{x - 9},3 Z", P, flat=True)
    r.pop()
    for f in (1, -1): r.shape(ell(-46 * f, 20, 11, 13), B)


def remote(r, B, P, C):
    r.shadow(0, 62, 30, 7)
    for i, a in enumerate((14, 25, 36)): r.line(f"M{-a},{-62 - i * 7} C{-a * .5},{-72 - i * 9} {a * .5},{-72 - i * 9} {a},{-62 - i * 7}", C, 5)
    r.shape("M-28,-46 C-28,-58 28,-58 28,-46 L30,48 C22,40 18,58 9,50 C3,44 -3,44 -9,50 C-18,58 -22,40 -30,48 Z", B)
    r.shape(ell(16, -42, 6, 6), '#e5484d', sw=3.5)
    eyes(r, 12, -20, .8); r.shape(ell(0, 0, 6, 7), '#5b2b55', flat=True)
    for y in (16, 29):
        for x in (-14, 0, 14): r.shape(rr(x - 5, y - 4, 10, 8, 3), P if (x + y) % 2 else CREAM, sw=3)


# 주방의 보스
def later(r, B, P, C):
    """이따 할게: 산더미처럼 쌓인 설거지"""
    r.shadow(0, 86, 100, 13)
    for x, y, w, t in ((-52, -58, 34, -14), (50, -50, 36, 12), (-10, -76, 38, 4), (2, -92, 30, -6)): plate(r, x, y, w, P, t)
    r.shape(rr(18, -120, 34, 34, 8), mix(C, '#ffffff', .35)); r.shape("M52,-110 C66,-112 66,-92 52,-94 L52,-99 C58,-99 58,-105 52,-104 Z", mix(C, '#ffffff', .35), sw=4)
    r.line("M-40,-62 L-58,-112", '#b9c3d6', 7); r.shape(ell(-61, -118, 11, 15), '#dfe6f2')
    for f in (1, -1): r.push(fx=f); r.shape("M-86,-24 C-116,-28 -116,14 -88,12 L-88,2 C-100,2 -100,-14 -86,-13 Z", dark(B, .2)); r.pop()
    r.shape("M-90,-34 L90,-34 C94,40 74,80 0,80 C-74,80 -94,40 -90,-34 Z", B)
    r.shape("M-72,-34 C-72,2 -58,4 -56,-12 C-52,18 -34,14 -32,-34 Z", dark(C, .3), flat=True); r.shape("M40,-34 C42,-8 54,-8 56,-18 C60,0 72,-6 72,-34 Z", dark(C, .3), flat=True)
    r.shape(rr(-98, -46, 196, 22, 10), mix(B, '#fffaf0', .55))
    eyes(r, 30, 12, 1.35, mix(B, '#ffffff', .25)); r.line("M-16,44 C-6,36 10,36 18,46", INK, 5)
    for x in (-54, 54): r.shape(ell(x, 34, 9, 5.5), '#f39a8b', flat=True)
    for x, y, k in ((-84, 62, 11), (-66, 72, 8), (82, 64, 12)): r.shape(ell(x, y, k, k), '#eef9ff', sw=4)


def night(r, B, P, C):
    """심야 배달 대왕: 배달통을 쓴 오토바이"""
    r.shadow(0, 86, 96, 12)
    for f in (1, -1): r.push(fx=f); r.shape("M-70,20 C-104,10 -112,34 -100,48 C-118,48 -112,72 -92,66 L-66,52 Z", '#ffb03b'); r.pop()
    r.shape(ell(0, 66, 26, 22), '#433f58'); r.shape(ell(0, 66, 11, 10), '#dfe6f2', sw=4)
    r.shape(rr(-76, -44, 152, 104, 18), B); r.shape(rr(-84, -56, 168, 26, 10), C)
    r.shape(rr(-56, 34, 112, 16, 7), P, sw=4)
    for x in (-34, 0, 34): r.shape(ell(x, 42, 4, 4), C, flat=True)
    r.shape("M-52,-56 C-52,-112 52,-112 52,-56 Z", mix(C, '#ffffff', .15)); r.shape("M-42,-60 C-40,-82 40,-82 42,-60 Z", '#33305c', sw=4); r.line("M-26,-66 C-20,-72 -12,-74 -6,-74", '#8fa6d8', 4)
    r.shape("M-24,-98 L-30,-128 L-12,-114 L0,-134 L12,-114 L30,-128 L24,-98 C10,-104 -10,-104 -24,-98 Z", '#ffc93d')
    for f in (1, -1): r.shape(ell(-28 * f, -4, 15, 14), '#ffffff', sw=4); r.shape(ell(-26 * f, 0, 6.5, 8), INK, flat=True); r.line(f"M{-46 * f},-26 L{-12 * f},-15", INK, 7)
    r.shape("M-16,16 C-8,26 8,26 16,16 Z", '#5b2b55', sw=4)


# 거실의 보스
def episode(r, B, P, C):
    """한 편만 더: 다음 화를 저절로 트는 텔레비전"""
    r.shadow(0, 86, 88, 12)
    for f in (1, -1): r.line(f"M{-14 * f},-70 L{-46 * f},-112", INK, 7); r.shape(ell(-48 * f, -115, 8, 8), C, sw=4); r.line(f"M{-52 * f},56 L{-64 * f},80", INK, 14); r.line(f"M{-52 * f},56 L{-64 * f},80", C, 6)
    r.shape(rr(-100, -72, 200, 134, 24), B); r.shape(rr(-82, -56, 164, 100, 14), '#2f2b55')
    r.shape("M-82,-20 C-40,-60 20,-56 82,-56 L82,-50 C30,-50 -30,-46 -82,4 Z", '#4b4680', flat=True)
    for f in (1, -1): r.shape(ell(-34 * f, -18, 14, 15), P, flat=True); r.shape(ell(-32 * f, -14, 6, 7.5), INK, flat=True); r.line(f"M{-50 * f},-38 L{-22 * f},-36", P, 5)
    r.shape("M-10,-2 L14,10 L-10,22 Z", '#e5484d', sw=4)
    r.line("M-62,34 L62,34", '#6f6aa8', 6); r.line("M-62,34 L18,34", '#e5484d', 6); r.shape(ell(18, 34, 7, 7), CREAM, sw=3.5)
    for x in (62, 76, 90): r.shape(ell(x - 4, 53, 4, 4), C, flat=True)


def sofa(r, B, P, C, guard=False):
    """푹신한 소파 대왕. guard면 쿠션을 앞에 세운다"""
    r.shadow(0, 86, 108, 13)
    for f in (1, -1): r.line(f"M{-76 * f},66 L{-82 * f},82", INK, 15); r.line(f"M{-76 * f},66 L{-82 * f},82", '#b5763c', 7)
    r.shape("M-84,60 C-96,-30 -70,-76 0,-76 C70,-76 96,-30 84,60 Z", B)
    r.line("M-40,-66 C-46,-40 -46,-20 -44,24 M40,-66 C46,-40 46,-20 44,24", dark(B, .22), 4)
    r.shape(rr(-72, 24, 144, 46, 16), mix(B, '#fffaf0', .35))
    for f in (1, -1): r.push(fx=f); r.shape("M-112,8 C-116,-18 -68,-20 -66,6 L-64,68 C-80,74 -98,74 -108,68 Z", mix(B, '#ffffff', .12)); r.line("M-98,4 C-94,-6 -80,-6 -78,6", dark(B, .22), 4); r.pop()
    r.shape("M-36,-68 L-42,-108 L-19,-92 L0,-116 L19,-92 L42,-108 L36,-68 C16,-78 -16,-78 -36,-68 Z", '#ffc93d')
    eyes(r, 25, -28, 1.25, mix(B, '#ffffff', .25)); r.line("M-16,2 C-6,12 8,11 17,0", INK, 5)
    r.push(0, 26 if guard else 46, 1.95 if guard else 1, 0 if guard else 6); r.shape("M-38,-26 C-14,-32 14,-32 38,-26 C44,-10 44,12 38,28 C14,34 -14,34 -38,28 C-44,12 -44,-10 -38,-26 Z", C, sw=2.8 if guard else 5)
    for x, y in ((-16, -8), (16, -8), (0, 8), (-16, 20), (16, 20)): r.shape(f"M{x},{y - 7} L{x + 7},{y} L{x},{y + 7} L{x - 7},{y} Z", P, flat=True)
    r.pop()
    if guard:
        for f in (1, -1): r.shape(ell(-82 * f, 24, 14, 17), mix(B, '#ffffff', .12))


# 방. rugy는 깔개의 높이이고, None이면 바닥만 그린다. left와 cols는 60씩 나눈 칸의 시작과 수
def kitchen(r, h=460, rugy=205, left=0, cols=7):
    tones = ['#f4ead2', '#d6e6dc']
    for i in range(left, left + cols):
        for j in range(h // 60 + 1): r.shape(f"M{i * 60},{j * 60} l60,0 l0,60 l-60,0 Z", tones[(i + j) % 2], flat=True)
    for i in range(left, left + cols + 1): r.line(f"M{i * 60},0 L{i * 60},{h}", '#c3cdbd', 2.5)
    for j in range(h // 60 + 1): r.line(f"M{left * 60},{j * 60} l{cols * 60},0", '#c3cdbd', 2.5)
    if rugy is None: return
    r.shape(rr(60, rugy - 74, 300, 148, 40), '#e99a5b'); r.shape(rr(76, rugy - 60, 268, 120, 30), '#f7c98b', flat=True)
    for x in (120, 165, 210, 255, 300): r.line(f"M{x},{rugy - 58} L{x},{rugy + 58}", '#efb06f', 7)


def living(r, h=460, rugy=205, left=0, cols=7):
    woods = ['#b98a6a', '#b08160', '#c09473']
    for j in range(h // 46 + 1): r.shape(f"M{left * 60},{j * 46} l{cols * 60},0 l0,46 l{-cols * 60},0 Z", woods[j % 3], flat=True); r.line(f"M{left * 60},{j * 46} l{cols * 60},0", '#946a4c', 3)
    for j, x in enumerate((90, 300, 190, 360, 50, 250, 130, 330, 210, 70)):
        for k in range(-420, 421, 420): left * 60 <= x + k <= (left + cols) * 60 and r.line(f"M{x + k},{j * 46} l0,46", '#946a4c', 3)
    if rugy is None: return
    r.shape(rr(34, rugy - 92, 352, 184, 16), '#6a6fb0'); r.shape(rr(52, rugy - 75, 316, 150, 10), '#8d92cf', flat=True); r.shape(rr(72, rugy - 57, 276, 114, 8), '#7a80c0', flat=True)
    for x in range(100, 340, 44): r.shape(f"M{x},{rugy - 18} l16,18 l-16,18 l-16,-18 Z", '#a9aee0', flat=True)


# 서재의 적
def paper(r, B, P, C):
    """구겨진 종이공: 옆으로 튕기며 굴러온다"""
    r.shadow(0, 46, 34, 8)
    r.shape("M-14,-42 L12,-46 L34,-32 L45,-6 L38,20 L20,38 L-8,42 L-34,30 L-44,4 L-38,-24 Z", mix(B, '#ffffff', .55))
    r.shape("M-14,-42 L4,-22 L34,-32 L12,-46 Z", mix(B, '#ffffff', .8), flat=True); r.shape("M-44,4 L-24,16 L-34,30 Z M20,38 L18,22 L38,20 Z", B, flat=True)
    r.line("M-14,-42 L4,-22 L34,-32 M4,-22 L-8,-8 M-44,4 L-24,16 L-34,30 M-24,16 L-10,26 M38,20 L18,22 L20,38", mix(C, '#ffffff', .2), 3)
    for f in (1, -1): r.shape(ell(-14 * f + 2, 2, 8, 9), '#ffffff', sw=3.4); r.shape(ell(-12 * f + 2, 4, 4, 5), INK, flat=True); r.line(f"M{-26 * f + 2},-13 L{-7 * f + 2},-7", INK, 4.4)
    r.line("M-5,21 C0,17 6,17 10,21", INK, 3.4)
    r.line("M-56,-20 C-66,-8 -66,8 -58,20 M57,-22 C67,-10 67,6 59,18", P, 5)


def dozy(r, B, P, C):
    """졸린 책: 펼칠 때마다 주변 적을 달랜다"""
    r.shadow(0, 62, 50, 9)
    for f in (1, -1): r.line(f"M{-18 * f},50 L{-20 * f},60", INK, 8)
    r.shape("M0,-44 C-20,-58 -48,-56 -60,-46 L-56,46 C-40,40 -16,42 0,54 C16,42 40,40 56,46 L60,-46 C48,-56 20,-58 0,-44 Z", B)
    r.shape("M0,-34 C-16,-46 -38,-46 -48,-40 L-46,34 C-32,30 -14,32 0,42 C14,32 32,30 46,34 L48,-40 C38,-46 16,-46 0,-34 Z", CREAM, sw=4); r.line("M0,-34 L0,-22 M0,30 L0,42", '#c9b99b', 3)
    eyes(r, 22, -8, .95, mix(B, '#ffffff', .3)); r.shape(ell(0, 14, 8, 10), '#5b2b55', sw=3.5)
    for f in (1, -1): r.line(f"M{-38 * f},20 L{-18 * f},23", '#c9b99b', 3)
    r.shape("M14,40 L28,36 L30,62 L22,55 L15,64 Z", C, sw=4)
    r.push(46, -66); r.line("M-8,-7 L6,-7 L-8,8 L6,8", INK, 9); r.line("M-8,-7 L6,-7 L-8,8 L6,8", P, 4); r.pop(); r.push(66, -86, .7); r.line("M-8,-7 L6,-7 L-8,8 L6,8", INK, 10); r.line("M-8,-7 L6,-7 L-8,8 L6,8", P, 4.6); r.pop()


# 현관의 적
def shoe(r, B, P, C):
    """짝 잃은 신발: 둘이 함께 다닌다"""
    r.shadow(0, 47, 56, 8)
    r.shape("M-46,32 L-46,-44 C-34,-52 -10,-52 -2,-42 C2,-14 20,-8 44,0 C60,6 60,24 56,36 Z", B)
    r.shape("M24,-5 C40,-1 52,2 55,14 C57,24 57,30 56,36 L30,36 C36,24 32,8 24,-5 Z", CREAM, flat=True); r.line("M24,-6 C34,6 36,22 31,34", INK, 4)
    r.shape(rr(-54, 28, 114, 18, 8), CREAM); r.line("M-46,37 L52,37", C, 3.4)
    r.shape("M-44,-46 C-36,-60 -12,-60 -4,-46 L-6,-38 L-42,-38 Z", dark(B, .35), sw=4)
    r.line("M2,-20 L18,-30 M12,-12 L27,-22", INK, 9); r.line("M2,-20 L18,-30 M12,-12 L27,-22", '#ffffff', 4.6)
    for x in (-32, -9): r.shape(ell(x, -8, 9.5, 11), '#ffffff', sw=3.6); r.shape(ell(x + 2, -5, 4.8, 6), INK, flat=True)
    r.line("M-44,-24 L-26,-17 M3,-25 L-14,-17", INK, 5); r.line("M-29,17 C-24,11 -16,11 -11,17", INK, 4)


def umbrella(r, B, P, C, flipped=False):
    """고집 센 우산: 몇 번은 튕겨 낸다. 다 튕겨 내면 바람에 뒤집힌다"""
    r.shadow(0, 72, 40, 8)
    r.line("M0,-20 L0,52 C0,70 -24,70 -24,54", INK, 13); r.line("M0,-20 L0,52 C0,70 -24,70 -24,54", '#b5763c', 6)
    if flipped:
        r.shape("M-66,-74 C-58,-44 -40,-18 0,-14 C40,-18 58,-44 66,-74 C54,-64 44,-62 34,-70 C24,-58 10,-58 0,-68 C-10,-58 -24,-58 -34,-70 C-44,-62 -54,-64 -66,-74 Z", B)
        r.shape("M-34,-70 C-30,-44 -18,-22 0,-14 C18,-22 30,-44 34,-70 C24,-58 10,-58 0,-68 C-10,-58 -24,-58 -34,-70 Z", mix(B, P, .6), flat=True); r.line("M-34,-70 C-30,-44 -18,-22 0,-14 C18,-22 30,-44 34,-70", INK, 3.6)
        for f in (1, -1): r.shape(ell(-17 * f, -34, 10, 11), '#ffffff', sw=3.6); r.shape(ell(-16 * f, -34, 4, 4.6), INK, flat=True)
        r.shape(ell(0, 4, 13, 11), B, sw=4); r.shape(ell(0, 4, 5, 5.6), '#5b2b55', flat=True)
        return
    r.shape("M-74,14 C-74,-76 74,-76 74,14 C64,2 48,2 38,14 C28,2 10,2 0,14 C-10,2 -28,2 -38,14 C-48,2 -64,2 -74,14 Z", B)
    r.shape("M-38,14 C-36,-24 -20,-50 0,-54 C20,-50 36,-24 38,14 C28,2 10,2 0,14 C-10,2 -28,2 -38,14 Z", mix(B, P, .6), flat=True); r.line("M-38,14 C-36,-24 -20,-50 0,-54 C20,-50 36,-24 38,14", INK, 3.6)
    r.line("M0,-54 L0,-68", INK, 8)
    for f in (1, -1): r.shape(ell(-15 * f, -18, 9, 10), '#ffffff', sw=3.6); r.shape(ell(-13 * f, -15, 4.6, 5.6), INK, flat=True); r.line(f"M{-28 * f},-36 L{-7 * f},-28", INK, 5)
    r.line("M-8,0 L8,0", INK, 4)
    for f in (1, -1): r.line(f"M{-84 * f},-30 L{-96 * f},-38 M{-86 * f},-8 L{-100 * f},-8", C, 5)


# 서재의 보스
def calendar(r, B, P, C, days=0):
    """작심삼일: 의욕이 사흘 간다. days는 지나간 날의 수"""
    r.shadow(0, 88, 84, 12)
    for f in (1, -1): r.line(f"M{-40 * f},70 L{-46 * f},86", INK, 14); r.line(f"M{-40 * f},70 L{-46 * f},86", C, 6); r.push(fx=f); r.shape("M-78,0 C-104,-8 -112,-34 -98,-40 C-88,-42 -88,-26 -76,-20 Z", dark(B, .12)); r.pop()
    r.push(0, 0, 1, 4); r.shape(rr(-80, -72, 160, 148, 14), mix(CREAM, C, .25)); r.pop()
    r.shape(rr(-80, -74, 160, 148, 14), CREAM); r.shape("M-80,-32 L-80,-60 C-80,-68 -74,-74 -66,-74 L66,-74 C74,-74 80,-68 80,-60 L80,-32 Z", B)
    for x in (-50, -17, 17, 50): r.line(f"M{x},-64 L{x},-90", INK, 12); r.line(f"M{x},-64 L{x},-90", '#dfe6f2', 5)
    r.shape(rr(-88, -44, 176, 20, 8), '#e5484d'); r.shape("M84,-40 L112,-54 L106,-36 L114,-20 L84,-28 Z", '#e5484d', sw=4); r.shape(ell(0, -34, 7, 7), '#ffffff', flat=True)
    for f in (1, -1):
        r.shape(ell(-30 * f, 0, 15, 16), '#ffffff', sw=4); r.shape(ell(-27 * f, 3, 7, 8.5), INK, flat=True)
        # 의욕이 떨어질수록 눈썹이 처지고 눈이 감긴다
        r.line(f"M{-50 * f},{-20 + days * 6} L{-14 * f},{-10 - days * 5}", INK, 6.5)
        if days > 1: r.shape(f"M{-46 * f},2 C{-46 * f},{-20} {-14 * f},{-20} {-14 * f},2 Z", mix(CREAM, C, .35), sw=4)
    if days < 2: r.shape("M-18,28 C-8,38 8,38 18,28 L14,42 C6,48 -6,48 -14,42 Z", '#5b2b55', sw=4)
    else: r.line("M-15,40 C-6,28 6,28 15,40", INK, 5.5)
    if days > 2: r.shape("M54,8 C60,18 60,26 54,26 C48,26 48,18 54,8 Z", '#8fd3f5', sw=3.4)
    for x in (-60, -36, 36)[:days]: r.line(f"M{x - 9},{44} L{x + 9},{60} M{x + 9},{44} L{x - 9},{60}", '#e5484d', 5)
    r.shape("M80,74 L80,44 C70,48 58,58 52,74 Z", mix(CREAM, C, .35), sw=4)


def tome(r, B, P, C):
    """잠 오는 백과사전: 하품이 옮는다"""
    r.shadow(0, 88, 102, 13)
    r.shape(rr(-98, 46, 196, 38, 10), dark(C, .1)); r.shape(rr(-86, 53, 176, 24, 5), CREAM, sw=4); r.line("M-78,61 L82,61 M-78,69 L82,69", '#cdbfa6', 2.6)
    r.shape("M-92,-58 C-92,-70 -84,-74 -74,-74 L78,-74 C88,-74 92,-68 92,-58 L92,48 L-92,48 Z", B); r.shape("M-92,-58 C-92,-70 -84,-74 -74,-74 L-62,-74 L-62,48 L-92,48 Z", dark(B, .18), flat=True); r.line("M-62,-74 L-62,48", INK, 4); r.line("M-92,-58 C-92,-70 -84,-74 -74,-74 L78,-74 C88,-74 92,-68 92,-58 L92,48 L-92,48 Z", INK, 5)
    for x, y in ((80, -62), (80, 36)): r.shape(f"M{x + 11},{y - 11 if y < 0 else y + 11} L{x - 12},{y - 11 if y < 0 else y + 11} L{x + 11},{y + 14 if y < 0 else y - 14} Z", '#ffc93d', flat=True)
    r.push(14, 0); eyes(r, 30, -26, 1.5, mix(B, '#ffffff', .25)); r.shape(ell(0, 14, 20, 24), '#5b2b55'); r.shape(ell(0, 27, 12, 8), '#f58a94', flat=True); r.shape(ell(48, 2, 9, 5.5), '#f39a8b', flat=True); r.shape(ell(-48, 2, 9, 5.5), '#f39a8b', flat=True); r.pop()
    r.shape("M-40,-70 C-30,-112 34,-124 84,-94 C74,-92 70,-86 68,-72 Z", C); r.shape(rr(-50, -80, 128, 19, 9), CREAM); r.shape(ell(90, -92, 12, 12), CREAM)
    for x, y in ((-6, -92), (24, -100), (46, -88)): r.shape(ell(x, y, 5, 5), P, flat=True)
    for x, y, k in ((-86, -100, 1.3), (-112, -128, .9)): r.push(x, y, k); r.line("M-9,-8 L8,-8 L-9,9 L8,9", INK, 10); r.line("M-9,-8 L8,-8 L-9,9 L8,9", P, 5); r.pop()


# 현관의 보스
def rain(r, B, P, C):
    """비 온대: 떠 있어서 밀리지 않는 먹구름"""
    r.shadow(0, 96, 76, 10); S = mix(B, '#5f5a80', .62)
    for x, y in ((-60, 60), (-24, 74), (52, 66)): r.shape(f"M{x},{y - 14} C{x + 10},{y + 2} {x + 8},{y + 12} {x},{y + 12} C{x - 8},{y + 12} {x - 10},{y + 2} {x},{y - 14} Z", '#8fd3f5', sw=4)
    r.shape("M8,30 L34,30 L22,56 L40,56 L4,98 L14,66 L-4,66 Z", '#ffe45c')
    r.shape("M-72,44 C-112,44 -116,-8 -80,-14 C-84,-56 -34,-72 -14,-46 C2,-84 66,-76 64,-32 C106,-38 118,40 74,44 Z", S)
    r.shape("M-80,-8 C-82,-44 -40,-58 -18,-34 C0,-68 48,-64 54,-34 C30,-46 12,-38 4,-20 C-20,-36 -56,-34 -80,-8 Z", mix(S, '#ffffff', .22), flat=True)
    for f in (1, -1): r.shape(ell(-30 * f, 0, 15, 14), '#ffffff', sw=4); r.shape(ell(-28 * f, 4, 6.5, 8), INK, flat=True); r.line(f"M{-52 * f},-24 L{-14 * f},-12", INK, 7)
    r.line("M-18,30 C-8,20 8,20 18,30", INK, 5.5)
    for f in (1, -1): r.shape(ell(-56 * f, 16, 9, 5.5), mix(B, '#f39a8b', .7), flat=True)


def bossking(r, B, P, C, mood='lazy'):
    """만사귀찮 대왕: 잠옷에 슬리퍼 차림으로 드러누운 귀찮음 군단의 왕. mood는 lazy, guard(이불을 뒤집어씀), rush(벌떡)"""
    r.shadow(0, 92, 124, 14)
    for f in (1, -1): r.push(74 * f, 74, 1, 14 * f); r.shape(ell(0, 0, 27, 17), '#f58ab0'); r.shape(ell(0, -8, 9, 8), '#fffaf0', sw=3.6); r.pop()
    r.shape("M-104,66 C-120,-6 -72,-76 0,-76 C72,-76 120,-6 104,66 C70,88 -70,88 -104,66 Z", B)
    r.shape("M-104,66 C-112,34 -104,8 -92,-14 C-64,14 -34,22 0,24 C34,22 64,14 92,-14 C104,8 112,34 104,66 C70,88 -70,88 -104,66 Z", C)
    for x, y in ((-74, 30), (-46, 58), (70, 34), (42, 62), (-86, 56), (88, 58)): r.shape(ell(x, y, 6, 6), P, flat=True)
    r.shape("M-20,22 L0,34 L20,22 L30,38 L0,54 L-30,38 Z", CREAM, sw=4); r.line("M0,54 L0,82", INK, 4); r.shape(ell(0, 66, 4.6, 4.6), '#ffc93d', flat=True)
    r.shape("M-46,-60 L-56,-106 L-28,-88 L-6,-120 L18,-92 L48,-112 L42,-60 C20,-72 -22,-72 -46,-60 Z", '#ffc93d')
    for x, y in ((-56, -107), (-6, -121), (48, -113)): r.shape(ell(x, y, 7, 7), '#e5484d', sw=4)
    if mood == 'rush':
        for f in (1, -1): r.shape(ell(-32 * f, -26, 17, 18), '#ffffff', sw=4); r.shape(ell(-28 * f, -23, 7, 8.5), INK, flat=True); r.line(f"M{-56 * f},-52 L{-14 * f},-38", INK, 7.5); r.shape(ell(-58 * f, -2, 10, 6), '#f39a8b', flat=True)
        r.shape("M-20,4 C-8,-2 8,-2 20,4 L15,20 C6,26 -6,26 -15,20 Z", '#5b2b55', sw=4)
        for f in (1, -1): r.shape(ell(-98 * f, 22, 21, 19), B); r.line(f"M{-104 * f},14 L{-88 * f},18", INK, 4)
        return
    eyes(r, 32, -26, 1.45, mix(B, '#ffffff', .22))
    if mood == 'guard':
        r.shape("M-122,84 C-134,20 -112,-6 -70,2 C-40,8 40,8 70,2 C112,-6 134,20 122,84 C80,100 -80,100 -122,84 Z", mix(P, '#ffffff', .25))
        r.shape("M-118,30 C-120,-2 -100,-6 -70,2 C-40,8 40,8 70,2 C100,-6 120,-2 118,30 C80,16 40,22 0,22 C-40,22 -80,16 -118,30 Z", CREAM)
        for x, y in ((-84, 58), (-44, 74), (0, 52), (44, 74), (84, 58)): r.shape(ell(x, y, 8, 8), C, flat=True)
        for f in (1, -1): r.shape(ell(-74 * f, 4, 17, 14), B)
        return
    for f in (1, -1): r.line(f"M{-44 * f},-6 C{-38 * f},-1 {-26 * f},-1 {-20 * f},-6", dark(B, .35), 3.6); r.shape(ell(-58 * f, -2, 10, 6), '#f39a8b', flat=True)
    r.line("M-14,6 C-6,0 8,0 16,8", INK, 5.4); r.shape("M12,8 C20,14 20,24 13,24 C7,24 6,16 12,8 Z", '#bfe6fb', sw=3.4)
    r.push(-104, 26, 1, 22); r.shape(rr(-15, -30, 30, 60, 9), '#4b4680'); r.shape(ell(0, -17, 5, 5), '#e5484d', flat=True)
    for y in (-2, 12): r.shape(ell(-6, y, 3.6, 3.6), CREAM, flat=True); r.shape(ell(6, y, 3.6, 3.6), CREAM, flat=True)
    r.pop(); r.shape(ell(-94, 40, 19, 17), B); r.shape(ell(96, 34, 19, 17), B)


# 서재와 현관의 방
def study(r, h=460, rugy=205, left=0, cols=7):
    """쪽마루: 세 줄씩 가로세로로 엇갈린다"""
    woods = ['#8f6a58', '#866250', '#977262']
    for j in range(h // 60 + 1):
        for i in range(left, left + cols):
            for k in range(3): r.shape(f"M{i * 60},{j * 60 + k * 20} l60,0 l0,20 l-60,0 Z" if (i + j) % 2 else f"M{i * 60 + k * 20},{j * 60} l20,0 l0,60 l-20,0 Z", woods[(i + 2 * j + k) % 3], flat=True)
            r.line(f"M{i * 60},{j * 60 + 20} l60,0 m-60,20 l60,0" if (i + j) % 2 else f"M{i * 60 + 20},{j * 60} l0,60 m20,-60 l0,60", '#77564a', 2)
            r.line(f"M{i * 60},{j * 60} l60,0 M{i * 60},{j * 60} l0,60", '#6b4b3e', 3)
    if rugy is None: return
    r.shape(rr(40, rugy - 84, 340, 168, 84), '#2f7a6b'); r.shape(rr(58, rugy - 67, 304, 134, 66), '#4fa08d', flat=True); r.shape(rr(80, rugy - 48, 260, 96, 48), '#3d8d7a', flat=True); r.shape(rr(98, rugy - 32, 224, 64, 32), '#4fa08d', flat=True)


def entry(r, h=460, rugy=205, left=0, cols=7):
    tones = ['#d9d3e3', '#cdc5da', '#e3dde9']
    for i in range(left * 2, (left + cols) * 2):
        for j in range(h // 30 + 1): r.shape(f"M{i * 30},{j * 30} l30,0 l0,30 l-30,0 Z", tones[(i * 5 + j * 4) % 3], flat=True)
    for i in range(left * 2, (left + cols) * 2 + 1): r.line(f"M{i * 30},0 L{i * 30},{h}", '#b4aac4', 2.2)
    for j in range(h // 30 + 1): r.line(f"M{left * 60},{j * 30} l{cols * 60},0", '#b4aac4', 2.2)
    if rugy is None: return
    r.shape(rr(56, rugy - 70, 308, 140, 14), '#a8643c'); r.shape(rr(74, rugy - 54, 272, 108, 8), '#c98a55', flat=True)
    for x, y, k in ((150, rugy + 8, 1.5), (262, rugy - 4, 1.5)):
        r.push(x, y, k, -14 if x < 200 else 12); r.shape(ell(0, 7, 13, 11), '#8a4f2c', flat=True)
        for a, b in ((-14, -5), (-5, -13), (6, -13), (15, -5)): r.shape(ell(a, b, 5, 6), '#8a4f2c', flat=True)
        r.pop()


def front_door(r):
    """집을 다 되찾은 날의 현관(420x300): 문이 열려 있고 바깥이 맑다"""
    r.shape("M0,0 l420,0 l0,300 l-420,0 Z", '#efe3cf', flat=True)
    for x in range(20, 420, 40): r.shape(f"M{x},0 l14,0 l0,210 l-14,0 Z", '#e7d8bf', flat=True)
    r.shape("M0,206 l420,0 l0,94 l-420,0 Z", '#d9d3e3', flat=True)
    for i in range(-3, 18): r.line(f"M{210 + (i - 7) * 26},206 L{210 + (i - 7) * 44},300", '#b4aac4', 2.4)
    for y in (222, 246, 278): r.line(f"M0,{y} l420,0", '#b4aac4', 2.4)
    r.line("M0,206 l126,0 M294,206 l126,0", INK, 4)
    # 문 너머
    r.shape("M126,22 l168,0 l0,186 l-168,0 Z", '#9fdcff', flat=True)
    r.shape(ell(252, 60, 21, 21), '#ffe45c', sw=4)
    for x, y, k in ((160, 66, 1), (212, 46, .7)): r.push(x, y, k); r.shape("M-24,10 C-34,10 -34,-6 -20,-6 C-18,-20 6,-20 10,-8 C24,-10 28,10 14,10 Z", '#ffffff', flat=True); r.pop()
    r.shape("M126,140 C160,116 200,128 226,138 C256,118 280,122 294,132 L294,208 L126,208 Z", '#7cc96a', flat=True)
    r.shape("M196,208 C200,178 222,164 214,136 L226,136 C240,166 238,184 252,208 Z", '#f2d9a6', flat=True)
    r.line("M156,150 L156,122", '#8a5a3c', 7); r.shape(ell(156, 106, 21, 23), '#4fa35a', sw=4)
    for x, y in ((180, 176), (144, 190), (272, 170)): r.shape(ell(x, y, 5, 5), '#ff9ac0', sw=2.6); r.shape(ell(x, y, 1.8, 1.8), '#ffe45c', flat=True)
    # 문틀과 안쪽으로 열린 문
    r.line("M126,208 L126,22 L294,22 L294,208", INK, 17); r.line("M126,206 L126,22 L294,22 L294,206", '#b5763c', 9)
    r.shape("M300,14 L372,-10 L372,248 L300,208 Z", '#d9824a'); r.shape("M314,36 L358,22 L358,108 L314,106 Z", '#b5683a', sw=4); r.shape("M314,124 L358,128 L358,216 L314,190 Z", '#b5683a', sw=4); r.shape(ell(310, 118, 6, 7), '#ffd34d', sw=4)
    # 햇빛과 발 매트
    r.shape("M134,208 L288,208 L330,300 L92,300 Z", '#fff3c4', flat=True, op=.6)
    r.shape("M136,236 L284,236 L306,286 L114,286 Z", '#a8643c'); r.shape("M148,243 L273,243 L289,279 L131,279 Z", '#c98a55', flat=True)
