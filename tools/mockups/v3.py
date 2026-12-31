"""3차 버전 시안: 서재와 현관의 적과 보스, 새 동료 5명, 방석.

실행: python3 tools/mockups/v3.py <내보낼 html>. 그다음 node tools/mockups/v2.cjs로 사진을 찍는다.
"""
import math
import sys
from pathlib import Path

from v2 import CSS, HERE, foe, place, thing, unique
from characters import mole, cat, turtle, sparrow, vacuum
from draw import INK, dark, ell, lite, mix, rr
from places import CREAM, bossking, calendar, dozy, entry, paper, rain, shoe, study, tome, umbrella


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


def shoes(r, B, P, C):
    r.push(26, -30, .72, -10); shoe(r, mix(B, C, .3), P, C); r.pop()
    r.push(-16, 24, .92); shoe(r, B, P, C); r.pop()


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
