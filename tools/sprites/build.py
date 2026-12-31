"""캐릭터 그림을 src/assets/sprites/*.svg로 내보낸다.

규격: 투명 배경 512x512, 발끝이 (256, 480). 이 규격만 지키면 그림을 다른 파일로 바꿔 끼울 수 있다.
실행: python3 tools/sprites/build.py
"""
from pathlib import Path

import characters as c
import places as p
from draw import Vec

ASSETS = Path(__file__).resolve().parents[2] / 'src' / 'assets'
OUT = ASSETS / 'sprites'
SIZE, FOOT = 512, 480

# 이름: (그리는 함수, 발끝 높이, 512 안에 담을 폭)
UNITS = {
    'cat': (c.cat, 75, 170),
    'owl': (c.owl, 77, 170),
    'chick': (c.chick, 62, 180),
    'mole': (c.mole, 78, 180),
    'sparrow': (c.sparrow, 66, 170),
    'worm': (c.worm, 76, 175),
    'raccoon': (c.raccoon, 76, 175),
    'gorilla': (c.gorilla, 82, 180),
    'turtle': (c.turtle, 65, 170),
    'vacuum': (c.vacuum, 46, 175),
}
# 가운데가 (0, 0)인 그림: (그리는 함수, 담을 폭)
ITEMS = {
    'item-bone-pistol': (c.item_pistol, 130),
    'item-snack-shotgun': (c.item_shotgun, 130),
    'item-red-scarf': (c.item_scarf, 120),
    'item-check-scarf': (c.item_check_scarf, 120),
    'item-squeaky-ball': (c.item_ball, 110),
    'item-old-doll': (c.item_doll, 118),
    'parcel': (c.parcel, 200),
}
ENEMIES = {
    'blanket': (c.blanket, 64, 190),
    'dust': (c.dust, 37, 98),
    'ramen': (c.ramen, 60, 175),
    'bug': (c.bug, 52, 172),
    'five-more-minutes': (c.alarm, 80, 200),
    'warm-blanket-king': (c.king, 84, 236),
    'dishes': (p.dishes, 63, 165),
    'plate': (p.saucer, 40, 105),
    'delivery': (p.delivery, 63, 165),
    'potato': (p.couch, 64, 165),
    'potato-bare': (lambda r, B, P, C: p.couch(r, B, P, C, cushion=False), 64, 165),
    'remote': (p.remote, 58, 190),
    'do-it-later': (p.later, 84, 262),
    'night-rider': (p.night, 88, 276),
    'one-more-episode': (p.episode, 86, 256),
    'cozy-sofa': (p.sofa, 88, 256),
    'cozy-sofa-guard': (lambda r, B, P, C: p.sofa(r, B, P, C, guard=True), 88, 256),
}
# 방: (그리는 함수, 옆으로 이어 붙일 바닥 무늬의 왼쪽 끝, 폭). 무늬의 가운데가 방의 가운데(210)와 겹친다
ROOMS = {
    'bedroom': (c.bedroom, 150, 120),
    'kitchen': (p.kitchen, 150, 120),
    'living': (p.living, 0, 420),
}


def dogs():
    """낀 총과 스카프마다 한 장씩. 이름은 dog-idle-<총>-<스카프>이고, 처음 모습(권총, 스카프 없음)은 dog-idle이다."""
    out = {}
    for scarf, neck in (('', None), ('-red-scarf', 'red'), ('-check-scarf', 'check')):
        for gun, held in (('', 'pistol'), ('-snack-shotgun', 'shotgun')):
            out[f'dog-idle{gun}{scarf}'] = (lambda r, g=held, n=neck: c.dog(r, gun=g, neck=n), 112, 300)
            out[f'dog-worry{gun}{scarf}'] = (lambda r, g=held, n=neck: c.dog(r, 'sly', g, n), 112, 300)
        out[f'dog-win{scarf}'] = (lambda r, n=neck: c.dog_joy(r, n), 128, 330)
    out['dog-nap'] = (c.dog_nap, 78, 260)
    return out


def svg(draw, foot, box):
    r = Vec()
    k = SIZE / box
    r.push(SIZE / 2, FOOT - foot * k, k)
    draw(r)
    return wrap(r, SIZE, SIZE)


def wrap(r, w, h):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">'
            f'<defs>{"".join(r.defs)}</defs>{"".join(r.o)}</svg>\n')


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    files = {name: svg(*spec) for name, spec in {**dogs(), **UNITS}.items()}
    for name, (draw, box) in ITEMS.items():
        files[name] = svg(draw, (FOOT - SIZE / 2) * box / SIZE, box)
    for name, (draw, foot, box) in ENEMIES.items():
        for element, colors in c.PALETTE.items():
            files[f'{name}-{element}'] = svg(lambda r: draw(r, *colors), foot, box)
    for name, (draw, left, width) in ROOMS.items():
        room = Vec()
        draw(room)
        files[name] = wrap(room, 420, 460)
        # 전투를 크게 볼 때의 긴 방
        tall = Vec()
        draw(tall, 900, 430)
        files[f'{name}-tall'] = wrap(tall, 420, 900)
        floor = Vec()
        floor.push(-left)
        draw(floor, 460, None)
        (ASSETS / 'floors').mkdir(exist_ok=True)
        (ASSETS / 'floors' / f'{name}.svg').write_text(wrap(floor, width, 460))
    for name, text in files.items():
        (OUT / f'{name}.svg').write_text(text)
    print(f'{len(files)}개, {sum(map(len, files.values())) // 1024}KB')


main()
