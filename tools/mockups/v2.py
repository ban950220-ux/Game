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
from places import CREAM, couch, delivery, dishes, episode, kitchen, later, living, night, remote, sofa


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
