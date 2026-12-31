"""주방과 거실: 적, 보스, 방. 적 함수는 모두 (r, 몸 색, 무늬 색, 소품 색)을 받는다."""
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
