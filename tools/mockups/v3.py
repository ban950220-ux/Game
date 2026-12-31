"""3차 버전 시안: 서재와 현관의 적과 보스, 새 동료 5명, 방석.

실행: python3 tools/mockups/v3.py <내보낼 html>. 그다음 node tools/mockups/v2.cjs로 사진을 찍는다.
"""
import sys
from pathlib import Path

from v2 import CSS, HERE, foe, place, thing, unique
from characters import cat, duck, fox, hedgehog, mole, parrot, sparrow, squirrel, turtle, vacuum
from draw import dark, ell, mix
from places import bossking, calendar, dozy, entry, paper, rain, shoe, study, tome, umbrella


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
