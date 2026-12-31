"""3차 버전 시안: 서재와 현관의 적과 보스, 새 동료 5명, 방석.

실행: python3 tools/mockups/v3.py <내보낼 html>. 그다음 node tools/mockups/v2.cjs로 사진을 찍는다.
"""
import math
import sys
from pathlib import Path

from v2 import CSS, HERE, foe, place, thing, unique
from characters import mole, cat, turtle, sparrow, vacuum
from draw import INK, dark, ell, lite, mix, rr
from places import CREAM, eyes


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
    r.shape("M-46,32 L-46,-44 C-34,-52 -10,-52 -2,-42 C2,-14 20,-8 44,0 C60,6 60,24 56,36 Z", B)
    r.shape("M24,-5 C40,-1 52,2 55,14 C57,24 57,30 56,36 L30,36 C36,24 32,8 24,-5 Z", CREAM, flat=True); r.line("M24,-6 C34,6 36,22 31,34", INK, 4)
    r.shape(rr(-54, 28, 114, 18, 8), CREAM); r.line("M-46,37 L52,37", C, 3.4)
    r.shape("M-44,-46 C-36,-60 -12,-60 -4,-46 L-6,-38 L-42,-38 Z", dark(B, .35), sw=4)
    r.line("M2,-20 L18,-30 M12,-12 L27,-22", INK, 9); r.line("M2,-20 L18,-30 M12,-12 L27,-22", '#ffffff', 4.6)
    for x in (-32, -9): r.shape(ell(x, -8, 9.5, 11), '#ffffff', sw=3.6); r.shape(ell(x + 2, -5, 4.8, 6), INK, flat=True)
    r.line("M-44,-24 L-26,-17 M3,-25 L-14,-17", INK, 5); r.line("M-29,17 C-24,11 -16,11 -11,17", INK, 4)


def shoes(r, B, P, C):
    """짝 잃은 신발: 둘이 함께 다닌다"""
    r.shadow(0, 66, 66, 10)
    r.push(26, -30, .72, -10); shoe(r, mix(B, C, .3), P, C); r.pop()
    r.push(-16, 24, .92); shoe(r, B, P, C); r.pop()


def umbrella(r, B, P, C):
    """고집 센 우산: 몇 번은 튕겨 낸다"""
    r.shadow(0, 72, 40, 8)
    r.line("M0,-20 L0,52 C0,70 -24,70 -24,54", INK, 13); r.line("M0,-20 L0,52 C0,70 -24,70 -24,54", '#b5763c', 6)
    r.shape("M-74,14 C-74,-76 74,-76 74,14 C64,2 48,2 38,14 C28,2 10,2 0,14 C-10,2 -28,2 -38,14 C-48,2 -64,2 -74,14 Z", B)
    r.shape("M-38,14 C-36,-24 -20,-50 0,-54 C20,-50 36,-24 38,14 C28,2 10,2 0,14 C-10,2 -28,2 -38,14 Z", mix(B, P, .6), flat=True); r.line("M-38,14 C-36,-24 -20,-50 0,-54 C20,-50 36,-24 38,14", INK, 3.6)
    r.line("M0,-54 L0,-68", INK, 8)
    for f in (1, -1): r.shape(ell(-15 * f, -18, 9, 10), '#ffffff', sw=3.6); r.shape(ell(-13 * f, -15, 4.6, 5.6), INK, flat=True); r.line(f"M{-28 * f},-36 L{-7 * f},-28", INK, 5)
    r.line("M-8,0 L8,0", INK, 4)
    for f in (1, -1): r.line(f"M{-84 * f},-30 L{-96 * f},-38 M{-86 * f},-8 L{-100 * f},-8", C, 5)


# 서재의 보스
def calendar(r, B, P, C):
    """작심삼일: 의욕이 사흘 간다"""
    r.shadow(0, 88, 84, 12)
    for f in (1, -1): r.line(f"M{-40 * f},70 L{-46 * f},86", INK, 14); r.line(f"M{-40 * f},70 L{-46 * f},86", C, 6); r.push(fx=f); r.shape("M-78,0 C-104,-8 -112,-34 -98,-40 C-88,-42 -88,-26 -76,-20 Z", dark(B, .12)); r.pop()
    r.push(0, 0, 1, 4); r.shape(rr(-80, -72, 160, 148, 14), mix(CREAM, C, .25)); r.pop()
    r.shape(rr(-80, -74, 160, 148, 14), CREAM); r.shape("M-80,-32 L-80,-60 C-80,-68 -74,-74 -66,-74 L66,-74 C74,-74 80,-68 80,-60 L80,-32 Z", B)
    for x in (-50, -17, 17, 50): r.line(f"M{x},-64 L{x},-90", INK, 12); r.line(f"M{x},-64 L{x},-90", '#dfe6f2', 5)
    r.shape(rr(-88, -44, 176, 20, 8), '#e5484d'); r.shape("M84,-40 L112,-54 L106,-36 L114,-20 L84,-28 Z", '#e5484d', sw=4); r.shape(ell(0, -34, 7, 7), '#ffffff', flat=True)
    for f in (1, -1): r.shape(ell(-30 * f, 0, 15, 16), '#ffffff', sw=4); r.shape(ell(-27 * f, 3, 7, 8.5), INK, flat=True); r.line(f"M{-50 * f},-20 L{-14 * f},-10", INK, 6.5)
    r.shape("M-18,28 C-8,38 8,38 18,28 L14,42 C6,48 -6,48 -14,42 Z", '#5b2b55', sw=4)
    for i, x in enumerate((-50, 50)): r.line(f"M{x - 9},{44} L{x + 9},{60} M{x + 9},{44} L{x - 9},{60}", '#e5484d', 5)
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


def bossking(r, B, P, C):
    """만사귀찮 대왕: 잠옷에 슬리퍼 차림으로 드러누운 귀찮음 군단의 왕"""
    r.shadow(0, 92, 124, 14)
    for f in (1, -1): r.push(74 * f, 74, 1, 14 * f); r.shape(ell(0, 0, 27, 17), '#f58ab0'); r.shape(ell(0, -8, 9, 8), '#fffaf0', sw=3.6); r.pop()
    r.shape("M-104,66 C-120,-6 -72,-76 0,-76 C72,-76 120,-6 104,66 C70,88 -70,88 -104,66 Z", B)
    r.shape("M-104,66 C-112,34 -104,8 -92,-14 C-64,14 -34,22 0,24 C34,22 64,14 92,-14 C104,8 112,34 104,66 C70,88 -70,88 -104,66 Z", C)
    for x, y in ((-74, 30), (-46, 58), (70, 34), (42, 62), (-86, 56), (88, 58)): r.shape(ell(x, y, 6, 6), P, flat=True)
    r.shape("M-20,22 L0,34 L20,22 L30,38 L0,54 L-30,38 Z", CREAM, sw=4); r.line("M0,54 L0,82", INK, 4); r.shape(ell(0, 66, 4.6, 4.6), '#ffc93d', flat=True)
    r.shape("M-46,-60 L-56,-106 L-28,-88 L-6,-120 L18,-92 L48,-112 L42,-60 C20,-72 -22,-72 -46,-60 Z", '#ffc93d')
    for x, y in ((-56, -107), (-6, -121), (48, -113)): r.shape(ell(x, y, 7, 7), '#e5484d', sw=4)
    eyes(r, 32, -26, 1.45, mix(B, '#ffffff', .22))
    for f in (1, -1): r.line(f"M{-44 * f},-6 C{-38 * f},-1 {-26 * f},-1 {-20 * f},-6", dark(B, .35), 3.6); r.shape(ell(-58 * f, -2, 10, 6), '#f39a8b', flat=True)
    r.line("M-14,6 C-6,0 8,0 16,8", INK, 5.4); r.shape("M12,8 C20,14 20,24 13,24 C7,24 6,16 12,8 Z", '#bfe6fb', sw=3.4)
    r.push(-104, 26, 1, 22); r.shape(rr(-15, -30, 30, 60, 9), '#4b4680'); r.shape(ell(0, -17, 5, 5), '#e5484d', flat=True)
    for y in (-2, 12): r.shape(ell(-6, y, 3.6, 3.6), CREAM, flat=True); r.shape(ell(6, y, 3.6, 3.6), CREAM, flat=True)
    r.pop(); r.shape(ell(-94, 40, 19, 17), B); r.shape(ell(96, 34, 19, 17), B)


# 방석. 가운데가 (0, 0)
def pad(r, c, trim): r.shape("M-54,-22 C-22,-34 22,-34 54,-22 C62,-6 62,16 54,30 C22,40 -22,40 -54,30 C-62,16 -62,-6 -54,-22 Z", c); [r.shape(ell(x, y, 7, 7), trim, sw=3.6) for x, y in ((-54, -22), (54, -22), (-54, 30), (54, 30))]


def puffy(r):
    pad(r, '#f79ab8', '#fffaf0')
    for x, y in ((0, 2), (-30, -4), (30, -4)): r.shape(ell(x, y, 5, 4), '#fffaf0', sw=3.4); r.line(f"M{x - 13},{y - 9} L{x - 6},{y - 4} M{x + 13},{y - 9} L{x + 6},{y - 4} M{x - 12},{y + 11} L{x - 5},{y + 5} M{x + 12},{y + 11} L{x + 5},{y + 5}", dark('#f79ab8', .3), 3)


def cool(r):
    pad(r, '#7cc8f2', '#2f7fd0')
    for x, y, k in ((-28, 2, 1), (28, 6, 1), (0, 2, 1.35)):
        r.push(x, y, k)
        for a in (0, 60, 120): r.push(0, 0, 1, a); r.line("M0,-13 L0,13 M-4,-10 L0,-6 L4,-10 M-4,10 L0,6 L4,10", '#ffffff', 3.4); r.pop()
        r.pop()


def pressure(r):
    pad(r, '#7cc96a', '#ffd34d')
    for j, y in enumerate((-13, 4, 21)):
        for i in range(5 - j % 2): x = (i - (4 - j % 2) / 2) * 20; r.shape(ell(x, y, 7, 6.4), '#e4f7b8', sw=3); r.shape(ell(x - 2, y - 2, 2.2, 1.8), '#ffffff', flat=True)


# 방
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
        for j in range(h // 30 + 1): r.shape(f"M{i * 30},{j * 30} l30,0 l0,30 l-30,0 Z", tones[(i * 5 + j * 3) % 3], flat=True)
    for i in range(left * 2, (left + cols) * 2 + 1): r.line(f"M{i * 30},0 L{i * 30},{h}", '#b4aac4', 2.2)
    for j in range(h // 30 + 1): r.line(f"M{left * 60},{j * 30} l{cols * 60},0", '#b4aac4', 2.2)
    if rugy is None: return
    r.shape(rr(56, rugy - 70, 308, 140, 14), '#a8643c'); r.shape(rr(74, rugy - 54, 272, 108, 8), '#c98a55', flat=True)
    for x, y, k in ((150, rugy + 8, 1.5), (262, rugy - 4, 1.5)):
        r.push(x, y, k, -14 if x < 200 else 12); r.shape(ell(0, 7, 13, 11), '#8a4f2c', flat=True)
        for a, b in ((-14, -5), (-5, -13), (6, -13), (15, -5)): r.shape(ell(a, b, 5, 6), '#8a4f2c', flat=True)
        r.pop()


COLORS = {'물': '#4aa3f0', '불': '#f0603a', '나무': '#5db55c', '흙': '#b5845a', '전기': '#f6c52f'}


def friend(draw, name, el, role, when):
    from v2 import svg
    return f'<div class="thing friend"><em>{when}</em>{svg(draw, 180)}<b>{name}</b><span><i style="background:{COLORS[el]}"></i>{el}</span><p>{role}</p></div>'


def sheet():
    from v2 import svg
    body = '<h1>3차에 새로 나오는 것</h1>'
    body += place(study, '서재', '31~40스테이지', [
        foe(paper, '구겨진 종이공', '옆으로 튕기며 굴러와요', 'water', 150), foe(dozy, '졸린 책', '주변 적의 기운을 채워 줘요', 'fire', 176),
        foe(calendar, '작심삼일', '의욕이 사흘 가고 꺾여요', 'wood', 262, '35스테이지 보스', 'boss'), foe(tome, '잠 오는 백과사전', '하품으로 우리 팀을 재워요', 'water', 280, '40스테이지 보스', 'boss')])
    body += place(entry, '현관', '41~50스테이지', [
        foe(shoes, '짝 잃은 신발', '한 짝이 남으면 화가 나요', 'fire', 170), foe(umbrella, '고집 센 우산', '몇 번은 튕겨 내요', 'electric', 200),
        foe(rain, '비 온대', '떠 있어서 밀리지 않아요', 'electric', 266, '45스테이지 보스', 'boss'), foe(bossking, '만사귀찮 대왕', '지금까지의 수를 다 써요', 'earth', 276, '50스테이지 마지막 보스', 'boss')])
    friends = [
        friend(fox, '모닥불 여우', '불', '불씨를 붙여 두고 터뜨리기', '서재에 들어서면'), friend(parrot, '라디오 앵무새', '전기', '동료 스킬 따라 하기', '작심삼일을 이기면'),
        friend(hedgehog, '선인장 고슴도치', '흙', '맞은 만큼 되돌려주기', '백과사전을 이기면'), friend(squirrel, '도토리 다람쥐', '나무', '모았다가 한꺼번에', '비 온대를 이기면'),
        friend(duck, '목욕 오리', '물', '방어선 회복', '산책하고 돌아오면')]
    body += f'<section class="row"><h2>새 동료<small>집을 되찾으면 한 마리씩 합류</small></h2><div>{"".join(friends)}</div></section>'
    pads = [thing(puffy, '푹신 방석', '조금씩 회복', 136), thing(cool, '쿨매트', '앞의 적이 느려짐', 136), thing(pressure, '지압 매트', '때리면 되돌려줌', 136)]
    links = [(squirrel, turtle, '도토리 저금통'), (fox, mole, '군고구마'), (hedgehog, cat, '건드리지 마'), (parrot, sparrow, '새벽 합창'), (duck, vacuum, '물걸레 대청소')]
    ls = ''.join(f'<div class="link">{svg(a, 190)}{svg(b, 190)}<b>{n}</b></div>' for a, b, n in links)
    body += f'<div class="two"><section class="row"><h2>방석<small>네 번째 장비 칸</small></h2><div>{"".join(pads)}</div></section><section class="row gift"><h2>새 링크<small>지금 동료와 이어진다</small></h2><div>{ls}</div></section></div>'
    return body


MORE = """
.friend{position:relative;padding-top:58px}.friend svg{width:176px;height:176px}.friend em{position:absolute;left:0;right:0;top:0;padding:8px 0;border-radius:18px 18px 0 0;background:#2c1d3a;color:#ffd84d;font-style:normal;font-size:21px}
.friend span{font-size:21px}.friend i{display:inline-block;width:18px;height:18px;margin-right:6px;border-radius:50%;border:3px solid #2c1d3a;vertical-align:-3px}
.two{display:flex;gap:28px}.two .row{margin:0}.two .row:first-child{flex:0 0 640px}.two .row:last-child{flex:1}
.two .thing b{font-size:25px}.two .thing p{font-size:19px;line-height:1.25}
.row .link{flex:1;text-align:center}.link svg{width:92px;height:92px;overflow:visible}.link svg+svg{display:block;margin:-8px auto 0}.link b{display:block;margin-top:14px;font-weight:400;font-size:22px;white-space:nowrap}
"""

if __name__ == '__main__':
    Path(sys.argv[1]).write_text(f'<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="{HERE.parents[1]}/node_modules/@fontsource/jua/index.css"><style>{CSS}{MORE}</style><body>{unique(sheet())}</body>')
