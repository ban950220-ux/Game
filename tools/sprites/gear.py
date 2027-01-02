"""장비 그림. 총은 손잡이가 (0, 0) 근처이고 총구가 오른쪽이다."""
import math

from characters import pistol, shotgun
from draw import INK, dark, ell, rr
from friends import W, dog_paw

CREAM = '#fffaf0'


def machinegun(r):
    r.shape(rr(-12, 6, 14, 24, 5), '#5a4a9c'); r.shape(rr(10, 8, 13, 26, 5), '#ffd34d')
    for y in (-13, -3): r.shape(rr(24, y, 42, 9, 4), '#b9c3d6', sw=4)
    r.shape(rr(-24, -16, 54, 27, 9), '#a99be8'); r.shape(rr(62, -17, 9, 27, 4), '#5a4a9c')
    r.shape(ell(-2, -3, 9, 9), '#f6c52f', sw=4); r.shape(ell(-5, -4, 1.5, 2), INK, flat=True); r.shape(ell(1, -4, 1.5, 2), INK, flat=True)


def bazooka(r):
    r.shape(rr(-6, 10, 14, 22, 5), '#3f8f4a'); r.shape(rr(-40, -20, 88, 32, 11), '#5db55c'); r.shape(rr(-46, -23, 13, 38, 5), '#3f8f4a')
    r.shape(ell(56, -4, 17, 17), '#d8ef5a'); r.line("M46,-16 C54,-10 54,2 46,8 M67,-15 C60,-9 60,1 67,7", '#ffffff', 3.4)
    r.shape(rr(38, -25, 13, 42, 5), '#ffd34d'); r.shape(ell(0, -4, 8, 8), CREAM, flat=True); r.shape(ell(0, -2, 4, 3.4), '#3f8f4a', flat=True)


def goldgun(r):
    r.shape(rr(-12, 4, 15, 26, 5), '#8a5f3c'); r.shape(rr(24, -9, 36, 17, 5), '#ffe9a0'); r.shape(rr(-20, -13, 48, 25, 8), '#f6c52f'); r.shape(rr(56, -13, 11, 25, 4), '#e0982a')
    for p in ((-8, -4), (-8, 3), (14, -4), (14, 3)): r.shape(ell(*p, 4.4, 4.2), '#ffffff', flat=True)
    r.shape(rr(-8, -3.4, 22, 6.4, 2), '#ffffff', flat=True); r.shape("M-28,-30 l4,9 l9,4 l-9,4 l-4,9 l-4,-9 l-9,-4 l9,-4 Z", '#fffaf0', sw=3.5)


def blossom(r, x, y, k=1.0, turn=0):
    r.push(x, y, k, turn)
    for i in range(5): a = math.pi * 2 * i / 5; r.shape(ell(8 * math.sin(a), -8 * math.cos(a), 7, 7), '#f9a8c4', sw=3.5)
    r.shape(ell(0, 0, 7, 7), '#fbc3d6', flat=True); r.shape(ell(0, 0, 3.6, 3.6), '#ffd34d', flat=True)
    r.pop()


# 가운데가 (0, 0)인 아이템 그림
def item_gun(draw, x, y, k):
    def item(r): r.push(x, y, k, -22); draw(r); r.pop()
    return item


def item_bell(r):
    r.shape("M-46,-24 C-22,2 22,2 46,-24 L46,-8 C22,20 -22,20 -46,-8 Z", '#e5484d'); r.shape(ell(0, 22, 20, 19), '#ffd34d'); r.line("M-19,20 L19,20", INK, 4); r.shape(ell(0, 29, 4.5, 4.5), INK, flat=True)


def item_rope(r):
    r.line("M-30,18 C-10,-22 10,26 32,-16", INK, 21); r.line("M-30,18 C-10,-22 10,26 32,-16", '#fffaf0', 13); r.line("M-20,2 L-10,6 M-4,-2 L4,8 M12,6 L20,2", '#e5484d', 5)
    for x, y in ((-32, 20), (34, -18)): r.shape(ell(x, y, 12, 12), '#4aa3f0')


def item_wreath(r):
    """목에 거는 꽃목걸이"""
    r.line("M0,-34 C-52,-34 -52,34 0,36 C52,34 52,-34 0,-34", INK, 11); r.line("M0,-34 C-52,-34 -52,34 0,36 C52,34 52,-34 0,-34", '#5db55c', 5)
    for x, y, k, t in ((-27, -25, .8, 10), (27, -25, .8, -10), (-39, 0, .95, 40), (39, 0, .95, -40), (-27, 25, 1.05, 20), (27, 25, 1.05, -20), (0, 36, 1.2, 0)): blossom(r, x, y, k, t)


def item_dumbbell(r):
    r.push(0, 0, 1, -24); r.line("M-20,0 L20,0", INK, 15); r.line("M-20,0 L20,0", '#fffaf0', 7)
    for f in (1, -1): r.push(fx=f); r.shape(rr(-34, -22, 15, 44, 6), '#5fb7c4'); r.shape(rr(-46, -15, 13, 30, 6), '#3b8fa0'); r.pop()
    r.pop()


def item_ribbon(r):
    r.shape("M-46,-26 C-22,0 22,0 46,-26 L46,-12 C22,16 -22,16 -46,-12 Z", '#3f8f4a'); r.shape("M-15,2 L15,2 L15,46 L0,34 L-15,46 Z", '#5db55c'); r.line("M-7,14 L7,14 M-7,22 L7,22", '#e9f8c9', 3.4)


def item_duster(r):
    r.push(0, 0, 1, 32); r.line("M0,6 L0,46", INK, 13); r.line("M0,6 L0,46", '#e8792f', 6)
    for x, y, k in ((-13, -4, 15), (13, -4, 15), (-9, -24, 14), (9, -24, 14), (0, -38, 12), (0, -12, 15)): r.shape(ell(x, y, k, k), '#fbdc6a', sw=4)
    r.pop()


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


# 강아지 위에 겹쳐 그리는 것. 자리는 friends.dog와 같다
def neck_none(r):
    """스카프가 없으면 파란 목줄과 뼈다귀 이름표"""
    r.shape("M-37,64 C-22,82 22,82 37,64 L36,73 C18,91 -18,91 -36,73 Z", '#3b7dd8'); r.shape(ell(0, 92, 9, 9), '#ffd34d', sw=4)


def neck_scarf(r, color='#e5484d', check=False):
    r.shape("M-39,62 C-22,86 22,86 39,62 L38,78 C18,98 -18,98 -38,78 Z", color); r.shape("M-14,86 L-30,112 L5,107 Z", color)
    if check:
        for x, y in ((-24, 79), (-8, 86), (8, 86), (24, 79), (-15, 100)): r.shape(f"M{x},{y-5} L{x+5},{y} L{x},{y+5} L{x-5},{y} Z", CREAM, flat=True)


def neck_check(r): neck_scarf(r, '#38a3a5', True)


def neck_bell(r):
    r.shape("M-37,64 C-22,82 22,82 37,64 L36,73 C18,91 -18,91 -36,73 Z", '#e5484d')
    r.shape(ell(0, 95, 13, 12), '#ffd34d', sw=4); r.line("M-12,94 L12,94", INK, 3); r.shape(ell(0, 100, 3, 3), INK, flat=True)


def neck_wreath(r):
    line = "M-37,64 C-24,90 24,90 37,64"
    r.line(line, INK, 11); r.line(line, '#5db55c', 5)
    for x, y, k, t in ((-36, 67, .8, 30), (36, 67, .8, -30), (-20, 80, .95, 15), (20, 80, .95, -15), (0, 86, 1.15, 0)): blossom(r, x, y, k, t)


def neck_ribbon(r):
    r.shape("M-9,80 L9,80 L9,117 L0,108 L-9,117 Z", '#5db55c', sw=4); r.line("M-4,94 L4,94 M-4,101 L4,101", '#e9f8c9', 2.6)
    r.shape("M-37,64 C-22,82 22,82 37,64 L36,75 C18,93 -18,93 -36,75 Z", '#3f8f4a')


def worn(draw):
    """강아지 몸과 같은 자리로 옮긴다."""
    def layer(r): r.push(0, -6, .92); draw(r); r.pop()
    return layer


def held(draw, x=70, y=74, k=1.24, turn=-50):
    """두 앞발과 그 사이의 총"""
    def layer(r):
        dog_paw(r)
        r.push(x, y, k, turn); draw(r); r.pop()
        r.shape(ell(84, 93, 13, 12), W); r.line("M80,97 L81,103 M88,96 L90,102", '#b9a4b4', 2.8)
    return worn(layer)


def cheering(r):
    """이겼을 때 번쩍 든 앞발"""
    dog_paw(r)
    r.push(60, 84, 1, 44); r.shape(rr(-12, -34, 24, 56, 12), W); r.pop(); r.shape(ell(83, 60, 16, 15), W); r.line("M80,50 L83,56 M90,53 L90,60", '#b9a4b4', 2.8)


def held_shotgun(r): shotgun(r, stock=False)


GUNS = {
    'bone-pistol': held(pistol), 'snack-shotgun': held(held_shotgun), 'squeaky-machinegun': held(machinegun, k=1.1),
    'tennis-bazooka': held(bazooka, 66, 78, 1.0), 'golden-bone-gun': held(goldgun, k=1.3),
}
NECKS = {
    'none': neck_none, 'red-scarf': neck_scarf, 'check-scarf': neck_check, 'bell-collar': neck_bell,
    'blossom-wreath': neck_wreath, 'bookmark-ribbon': neck_ribbon,
}
