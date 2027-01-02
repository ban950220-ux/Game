"""캐릭터 그림을 src/assets/sprites/*.svg로 내보낸다.

규격: 투명 배경 512x512, 발끝이 (256, 480). 이 규격만 지키면 그림을 다른 파일로 바꿔 끼울 수 있다.
실행: python3 tools/sprites/build.py
"""
from pathlib import Path

import characters as c
import friends as f
import gear as g
import places as p
from draw import Soft, Vec

ASSETS = Path(__file__).resolve().parents[2] / 'src' / 'assets'
OUT = ASSETS / 'sprites'
SIZE, FOOT = 512, 480

# 이름: (그리는 함수, 발끝 높이, 512 안에 담을 폭)
UNITS = {
    'cat': (f.cat, 75, 170),
    'owl': (f.owl, 77, 170),
    'chick': (f.chick, 62, 180),
    'mole': (f.mole, 78, 180),
    'sparrow': (f.sparrow, 66, 170),
    'worm': (f.worm, 76, 175),
    'raccoon': (f.raccoon, 76, 175),
    'gorilla': (f.gorilla, 82, 180),
    'turtle': (f.turtle, 65, 170),
    'vacuum': (f.vacuum, 46, 175),
    'fox': (f.fox, 78, 175),
    'parrot': (f.parrot, 78, 185),
    'hedgehog': (f.hedgehog, 74, 185),
    'squirrel': (f.squirrel, 78, 180),
    'duck': (f.duck, 75, 185),
}
# 가운데가 (0, 0)인 그림: (그리는 함수, 담을 폭)
ITEMS = {
    'item-bone-pistol': (c.item_pistol, 130),
    'item-snack-shotgun': (c.item_shotgun, 130),
    'item-red-scarf': (c.item_scarf, 120),
    'item-check-scarf': (c.item_check_scarf, 120),
    'item-squeaky-ball': (c.item_ball, 110),
    'item-old-doll': (c.item_doll, 118),
    'item-squeaky-machinegun': (g.item_gun(g.machinegun, -20, 4, 1.05), 130),
    'item-tennis-bazooka': (g.item_gun(g.bazooka, -10, 4, .95), 130),
    'item-golden-bone-gun': (g.item_gun(g.goldgun, -8, 6, 1.0), 130),
    'item-bell-collar': (g.item_bell, 120),
    'item-tug-rope': (g.item_rope, 110),
    'item-blossom-wreath': (g.item_wreath, 120),
    'item-soft-dumbbell': (g.item_dumbbell, 110),
    'item-bookmark-ribbon': (g.item_ribbon, 120),
    'item-feather-duster': (g.item_duster, 120),
    'item-puffy-pad': (g.puffy, 138),
    'item-cool-mat': (g.cool, 138),
    'item-pressure-mat': (g.pressure, 138),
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
    'paper': (p.paper, 46, 150),
    'dozy': (p.dozy, 62, 190),
    'shoe': (p.shoe, 47, 130),
    'umbrella': (p.umbrella, 72, 215),
    'umbrella-flipped': (lambda r, B, P, C: p.umbrella(r, B, P, C, flipped=True), 72, 215),
    'three-days': (p.calendar, 88, 262),
    'three-days-1': (lambda r, B, P, C: p.calendar(r, B, P, C, 1), 88, 262),
    'three-days-2': (lambda r, B, P, C: p.calendar(r, B, P, C, 2), 88, 262),
    'three-days-3': (lambda r, B, P, C: p.calendar(r, B, P, C, 3), 88, 262),
    'sleepy-tome': (p.tome, 88, 290),
    'rainy-day': (p.rain, 96, 266),
    'lazy-king': (p.bossking, 92, 276),
    'lazy-king-guard': (lambda r, B, P, C: p.bossking(r, B, P, C, 'guard'), 92, 276),
    'lazy-king-rush': (lambda r, B, P, C: p.bossking(r, B, P, C, 'rush'), 92, 276),
}
# 방: (그리는 함수, 옆으로 이어 붙일 바닥 무늬의 왼쪽 끝, 폭). 무늬의 가운데가 방의 가운데(210)와 겹친다
ROOMS = {
    'bedroom': (c.bedroom, 150, 120),
    'kitchen': (p.kitchen, 150, 120),
    'living': (p.living, 0, 420),
    'study': (p.study, 30, 360),
    'entry': (p.entry, 30, 360),
}


def dogs():
    """강아지 몸과, 그 위에 겹치는 목에 두른 것과 총. 장비마다 한 장이면 된다."""
    idle, win = (112, 300), (128, 330)
    out = {'dog-idle': (f.dog, *idle), 'dog-worry': (lambda r: f.dog(r, 'worry'), *idle), 'dog-win': (f.dog_joy, *win), 'dog-nap': (f.dog_nap, 78, 260)}
    for kind, draw in g.NECKS.items():
        out[f'dog-neck-{kind}'] = (g.worn(draw), *idle)
        out[f'dog-win-neck-{kind}'] = (draw, *win)
    for kind, draw in g.GUNS.items():
        out[f'dog-gun-{kind}'] = (draw, *idle)
    out['dog-win-paws'] = (g.cheering, *win)
    return out


def svg(draw, foot, box, kind=Vec):
    r = kind()
    k = SIZE / box
    r.push(SIZE / 2, FOOT - foot * k, k)
    draw(r)
    return wrap(r, SIZE, SIZE)


def wrap(r, w, h):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">'
            f'<defs>{"".join(r.defs)}</defs>{"".join(r.o)}</svg>\n')


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob('*.svg'): old.unlink()
    files = {name: svg(*spec, Soft) for name, spec in {**dogs(), **UNITS}.items()}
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
    scene = Vec()
    p.front_door(scene)
    files['front-door'] = wrap(scene, 420, 300)
    for name, text in files.items():
        (OUT / f'{name}.svg').write_text(text)
    print(f'{len(files)}개, {sum(map(len, files.values())) // 1024}KB')


main()
