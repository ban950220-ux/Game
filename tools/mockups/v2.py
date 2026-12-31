"""2차 버전 시안: 새 장소 두 곳의 적과 보스, 새 동료, 새 장비.

실행: python3 tools/mockups/v2.py <내보낼 html>. 그다음 tools/mockups/v2.cjs로 사진을 찍는다.
"""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / 'sprites'))

import characters as c
from characters import PALETTE
from draw import INK, Vec, dark, ell, mix, rr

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
def couch(r, B, P, C):
    r.shadow(0, 62, 54, 10)
    for f in (1, -1): r.shape(ell(-20 * f, 56, 13, 8), dark(B, .15))
    r.shape("M-42,12 C-48,-34 -26,-66 4,-64 C36,-62 48,-28 42,14 C38,48 -36,50 -42,12 Z", B)
    for x, y in ((-24, -38), (24, -46), (30, -18)): r.shape(ell(x, y, 4, 3), dark(B, .25), flat=True)
    eyes(r, 16, -20, .95, mix(B, '#ffffff', .3)); r.line("M-8,0 C-3,5 4,4 8,-2", INK, 3.6)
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


def sofa(r, B, P, C):
    """푹신한 소파 대왕"""
    r.shadow(0, 86, 108, 13)
    for f in (1, -1): r.line(f"M{-76 * f},66 L{-82 * f},82", INK, 15); r.line(f"M{-76 * f},66 L{-82 * f},82", '#b5763c', 7)
    r.shape("M-84,60 C-96,-30 -70,-76 0,-76 C70,-76 96,-30 84,60 Z", B)
    r.line("M-40,-66 C-46,-40 -46,-20 -44,24 M40,-66 C46,-40 46,-20 44,24", dark(B, .22), 4)
    r.shape(rr(-72, 24, 144, 46, 16), mix(B, '#fffaf0', .35))
    for f in (1, -1): r.push(fx=f); r.shape("M-112,8 C-116,-18 -68,-20 -66,6 L-64,68 C-80,74 -98,74 -108,68 Z", mix(B, '#ffffff', .12)); r.line("M-98,4 C-94,-6 -80,-6 -78,6", dark(B, .22), 4); r.pop()
    r.shape("M-36,-68 L-42,-108 L-19,-92 L0,-116 L19,-92 L42,-108 L36,-68 C16,-78 -16,-78 -36,-68 Z", '#ffc93d')
    eyes(r, 25, -28, 1.25, mix(B, '#ffffff', .25)); r.line("M-16,2 C-6,12 8,11 17,0", INK, 5)
    r.push(0, 46, 1, 6); r.shape("M-38,-26 C-14,-32 14,-32 38,-26 C44,-10 44,12 38,28 C14,34 -14,34 -38,28 C-44,12 -44,-10 -38,-26 Z", C)
    for x, y in ((-16, -8), (16, -8), (0, 8), (-16, 20), (16, 20)): r.shape(f"M{x},{y - 7} L{x + 7},{y} L{x},{y + 7} L{x - 7},{y} Z", P, flat=True)
    r.pop()


# 방
def kitchen(r, h=460, rugy=205, left=0, cols=7):
    tones = ['#f4ead2', '#d6e6dc']
    for i in range(left, left + cols):
        for j in range(h // 60 + 1): r.shape(f"M{i * 60},{j * 60} l60,0 l0,60 l-60,0 Z", tones[(i + j) % 2], flat=True)
    for i in range(left, left + cols + 1): r.line(f"M{i * 60},0 L{i * 60},{h}", '#c3cdbd', 2.5)
    for j in range(h // 60 + 1): r.line(f"M{left * 60},{j * 60} l{cols * 60},0", '#c3cdbd', 2.5)
    r.shape(rr(60, rugy - 74, 300, 148, 40), '#e99a5b'); r.shape(rr(76, rugy - 60, 268, 120, 30), '#f7c98b', flat=True)
    for x in (120, 165, 210, 255, 300): r.line(f"M{x},{rugy - 58} L{x},{rugy + 58}", '#efb06f', 7)


def living(r, h=460, rugy=205, left=0, cols=7):
    woods = ['#b98a6a', '#b08160', '#c09473']
    for j in range(h // 46 + 1): r.shape(f"M{left * 60},{j * 46} l{cols * 60},0 l0,46 l{-cols * 60},0 Z", woods[j % 3], flat=True); r.line(f"M{left * 60},{j * 46} l{cols * 60},0", '#946a4c', 3)
    for j, x in enumerate((90, 300, 190, 360, 50, 250, 130, 330, 210, 70)):
        for k in range(-420, 421, 420): left * 60 <= x + k <= (left + cols) * 60 and r.line(f"M{x + k},{j * 46} l0,46", '#946a4c', 3)
    r.shape(rr(34, rugy - 92, 352, 184, 16), '#6a6fb0'); r.shape(rr(52, rugy - 75, 316, 150, 10), '#8d92cf', flat=True); r.shape(rr(72, rugy - 57, 276, 114, 8), '#7a80c0', flat=True)
    for x in range(100, 340, 44): r.shape(f"M{x},{rugy - 18} l16,18 l-16,18 l-16,-18 Z", '#a9aee0', flat=True)


# 총. 손잡이가 (0, 0) 근처이고 총구가 오른쪽이다
def machinegun(r):
    r.shape(rr(-12, 6, 14, 24, 5), '#5a4a9c'); r.shape(rr(10, 8, 13, 26, 5), '#ffd34d')
    for y in (-13, -3): r.shape(rr(24, y, 42, 9, 4), '#b9c3d6', sw=4)
    r.shape(rr(-24, -16, 54, 27, 9), '#a99be8'); r.shape(rr(62, -17, 9, 27, 4), '#5a4a9c')
    r.shape(ell(-2, -3, 9, 9), '#f6c52f', sw=4); r.shape(ell(-5, -4, 1.5, 2), INK, flat=True); r.shape(ell(1, -4, 1.5, 2), INK, flat=True)


def bazooka(r):
    r.shape(rr(-6, 10, 14, 22, 5), '#3f8f4a'); r.shape(rr(-40, -20, 88, 32, 11), '#5db55c'); r.shape(rr(-46, -23, 13, 38, 5), '#3f8f4a')
    r.shape(ell(56, -4, 17, 17), '#d8ef5a'); r.line("M46,-16 C54,-10 54,2 46,8 M67,-15 C60,-9 60,1 67,7", '#ffffff', 3.4)
    r.shape(rr(38, -25, 13, 42, 5), '#ffd34d'); r.shape(ell(0, -4, 8, 8), CREAM, flat=True); r.shape(ell(0, -2, 4, 3.4), '#3f8f4a', flat=True)


def bell(r):
    r.shape("M-46,-24 C-22,2 22,2 46,-24 L46,-8 C22,20 -22,20 -46,-8 Z", '#e5484d'); r.shape(ell(0, 22, 20, 19), '#ffd34d'); r.line("M-19,20 L19,20", INK, 4); r.shape(ell(0, 29, 4.5, 4.5), INK, flat=True)


def rope(r):
    r.line("M-30,18 C-10,-22 10,26 32,-16", INK, 21); r.line("M-30,18 C-10,-22 10,26 32,-16", '#fffaf0', 13); r.line("M-20,2 L-10,6 M-4,-2 L4,8 M12,6 L20,2", '#e5484d', 5)
    for x, y in ((-32, 20), (34, -18)): r.shape(ell(x, y, 12, 12), '#4aa3f0')


def blossom(r, x, y, k=1.0, turn=0):
    r.push(x, y, k, turn)
    for i in range(5): a = math.pi * 2 * i / 5; r.shape(ell(8 * math.sin(a), -8 * math.cos(a), 7, 7), '#f9a8c4', sw=3.5)
    r.shape(ell(0, 0, 7, 7), '#fbc3d6', flat=True); r.shape(ell(0, 0, 3.6, 3.6), '#ffd34d', flat=True)
    r.pop()


def wreath(r):
    """목에 거는 꽃목걸이"""
    r.line("M0,-34 C-52,-34 -52,34 0,36 C52,34 52,-34 0,-34", INK, 11); r.line("M0,-34 C-52,-34 -52,34 0,36 C52,34 52,-34 0,-34", '#5db55c', 5)
    for x, y, k, t in ((-27, -25, .8, 10), (27, -25, .8, -10), (-39, 0, .95, 40), (39, 0, .95, -40), (-27, 25, 1.05, 20), (27, 25, 1.05, -20), (0, 36, 1.2, 0)): blossom(r, x, y, k, t)


def dumbbell(r):
    r.push(0, 0, 1, -24); r.line("M-20,0 L20,0", INK, 15); r.line("M-20,0 L20,0", '#fffaf0', 7)
    for f in (1, -1): r.push(fx=f); r.shape(rr(-34, -22, 15, 44, 6), '#5fb7c4'); r.shape(rr(-46, -15, 13, 30, 6), '#3b8fa0'); r.pop()
    r.pop()


def ribbon(r):
    r.shape("M-46,-26 C-22,0 22,0 46,-26 L46,-12 C22,16 -22,16 -46,-12 Z", '#3f8f4a'); r.shape("M-15,2 L15,2 L15,46 L0,34 L-15,46 Z", '#5db55c'); r.line("M-7,14 L7,14 M-7,22 L7,22", '#e9f8c9', 3.4)


def duster(r):
    r.push(0, 0, 1, 32); r.line("M0,6 L0,46", INK, 13); r.line("M0,6 L0,46", '#e8792f', 6)
    for x, y, k in ((-13, -4, 15), (13, -4, 15), (-9, -24, 14), (9, -24, 14), (0, -38, 12), (0, -12, 15)): r.shape(ell(x, y, k, k), '#fbdc6a', sw=4)
    r.pop()


def goldgun(r):
    r.shape(rr(-12, 4, 15, 26, 5), '#8a5f3c'); r.shape(rr(24, -9, 36, 17, 5), '#ffe9a0'); r.shape(rr(-20, -13, 48, 25, 8), '#f6c52f'); r.shape(rr(56, -13, 11, 25, 4), '#e0982a')
    for p in ((-8, -4), (-8, 3), (14, -4), (14, 3)): r.shape(ell(*p, 4.4, 4.2), '#ffffff', flat=True)
    r.shape(rr(-8, -3.4, 22, 6.4, 2), '#ffffff', flat=True); r.shape("M-28,-30 l4,9 l9,4 l-9,4 l-4,9 l-4,-9 l-9,-4 l9,-4 Z", '#fffaf0', sw=3.5)


def svg(draw, box, foot=0, size=100):
    r = Vec(); r.push(size / 2, size / 2 - foot * size / box, size / box); draw(r)
    return f'<svg viewBox="0 0 {size} {size}"><defs>{"".join(r.defs)}</defs>{"".join(r.o)}</svg>'


def unique(html):
    """그림마다 같은 번호를 쓰는 clip 이름이 겹치지 않게 한다"""
    parts = html.split('<svg '); out = [parts[0]]
    for i, p in enumerate(parts[1:]): out.append(p.replace('id="c', f'id="s{i}c').replace('url(#c', f'url(#s{i}c'))
    return '<svg '.join(out)


def room(draw):
    r = Vec(); draw(r, 420, 210, -7, 21)
    return f'<svg class="room" viewBox="-210 70 840 280" preserveAspectRatio="xMidYMid slice"><defs>{"".join(r.defs)}</defs>{"".join(r.o)}</svg>'


NAMES = {'water': '물', 'fire': '불', 'earth': '흙', 'wood': '나무', 'electric': '전기'}


def foe(draw, name, desc, element, box, tag='', cls=''):
    dot = f'<i style="background:{ {"water": "#4aa3f0", "fire": "#f0603a", "wood": "#5db55c", "earth": "#b5845a", "electric": "#f6c52f"}[element] }"></i>'
    return f'<div class="foe {cls}">{svg(lambda r: draw(r, *PALETTE[element]), box)}<b>{name}</b><p>{desc}</p>' + (f'<span>{dot}{tag} {NAMES[element]}</span>' if tag else '') + '</div>'


def thing(draw, name, desc, box): return f'<div class="thing">{svg(draw, box)}<b>{name}</b><p>{desc}</p></div>'


def place(draw, title, stages, foes): return f'<section class="place">{room(draw)}<h2>{title}<small>{stages}</small></h2><div class="foes">{"".join(foes)}</div></section>'


def sheet():
    body = '<h1>2차에 새로 나오는 것</h1>'
    body += place(kitchen, '주방', '11~20스테이지', [
        foe(dishes, '설거지 탑', '쓰러지면 접시 두 장으로 갈라져요', 'water', 165), foe(delivery, '배달 봉투', '약하지만 아주 빨라요', 'fire', 165),
        foe(later, '이따 할게', '체력이 줄 때마다 접시를 쏟아요', 'earth', 262, '15스테이지 보스', 'boss'), foe(night, '심야 배달 대왕', '가끔 확 달려들어요', 'fire', 276, '20스테이지 보스', 'boss')])
    body += place(living, '거실', '21~30스테이지', [
        foe(couch, '소파 감자', '쿠션으로 막아서 절반만 아파해요', 'earth', 165), foe(remote, '리모컨 유령', '주변 적을 빠르게 해요', 'electric', 190),
        foe(episode, '한 편만 더', '되감기로 체력을 되찾아요', 'electric', 256, '25스테이지 보스', 'boss'), foe(sofa, '푹신한 소파 대왕', '쿠션 방패를 세웠다 내려요', 'wood', 256, '30스테이지 보스', 'boss')])
    items = [
        thing(lambda r: (r.push(-14, 0, 1.15, -22), machinegun(r), r.pop()), '삑삑이 기관총', '약하지만 아주 빠르게', 130), thing(lambda r: (r.push(-6, 2, 1.0, -22), bazooka(r), r.pop()), '테니스공 바주카', '느리지만 크게 터짐', 130),
        thing(bell, '방울 목걸이', '치명타', 120), thing(rope, '터그 로프', '동료 공격력', 120)]
    gifts = [
        thing(wreath, '벚꽃 화환', '산책 30번', 120), thing(dumbbell, '말랑 아령', '운동 30번', 120), thing(ribbon, '책갈피 리본', '책읽기 30번', 120), thing(duster, '먼지떨이', '청소 30번', 120),
        thing(lambda r: (r.push(-16, 6, 1.25, -22), goldgun(r), r.pop()), '황금 뼈다귀 총', '산책 100번', 130)]
    body += f'<section class="row"><h2>새 장비<small>뽑기에서</small></h2><div>{"".join(items)}</div></section>'
    body += f'<section class="row gift"><h2>생활이 쌓이면 받는 것<small>누적 횟수로만</small></h2><div>{"".join(gifts)}</div></section>'
    return body


CSS = """
*{box-sizing:border-box;margin:0}body{width:1600px;padding:52px;background:#2a2342;color:#fff;font-family:Jua,sans-serif;font-weight:400}
h1{font-size:54px;font-weight:400;margin-bottom:32px}h2{font-size:36px;font-weight:400}h2 small{margin-left:16px;font-size:24px;opacity:.85}
.place{position:relative;height:500px;margin-bottom:32px;border:6px solid #1a1430;border-radius:36px;overflow:hidden}.room{position:absolute;inset:0;width:100%;height:100%}
.place h2{position:absolute;left:24px;top:20px;padding:8px 24px;border-radius:20px;background:#2c1d3a}
.foes{position:absolute;inset:86px 20px 16px;display:flex;justify-content:space-between;align-items:flex-end}
.foe{width:290px;text-align:center}.boss{width:440px}.foe svg{display:block;width:190px;height:190px;margin:0 auto 10px;overflow:visible}.boss svg{width:266px;height:266px}
.foe b,.foe p,.foe span{display:block;font-weight:400}.foe b{padding-top:10px;background:#2c1d3a;border-radius:18px 18px 0 0;font-size:29px}.foe p{padding:2px 8px 10px;background:#2c1d3a;font-size:21px;color:#e3dcf5;border-radius:0 0 18px 18px}
.boss p{border-radius:0;padding-bottom:4px}.foe span{padding-bottom:10px;background:#2c1d3a;border-radius:0 0 18px 18px;font-size:21px;color:#ffd84d}.foe i{display:inline-block;width:18px;height:18px;margin-right:8px;border-radius:50%;border:2px solid #fff;vertical-align:-2px}
.row{margin-bottom:28px;padding:26px 28px;border-radius:32px;background:#f9e4bb;color:#2c1d3a}.row>div{display:flex;gap:18px;margin-top:18px}.gift{background:#ded7f5;margin-bottom:0}
.thing{flex:1;padding:16px 8px 18px;text-align:center;background:#fff;border:5px solid #2c1d3a;border-radius:26px}.thing svg{width:132px;height:132px;overflow:visible}.thing b{display:block;font-weight:400;font-size:27px}.thing p{font-size:21px;color:#5d4d74}
"""

if __name__ == '__main__':
    Path(sys.argv[1]).write_text(f'<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="{HERE.parents[1]}/node_modules/@fontsource/jua/index.css"><style>{CSS}</style><body>{unique(sheet())}</body>')
