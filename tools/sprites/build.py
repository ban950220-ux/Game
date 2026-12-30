"""캐릭터 그림을 src/assets/sprites/*.svg로 내보낸다.

규격: 투명 배경 512x512, 발끝이 (256, 480). 이 규격만 지키면 그림을 다른 파일로 바꿔 끼울 수 있다.
실행: python3 tools/sprites/build.py
"""
from pathlib import Path

import characters as c
from draw import Vec

OUT = Path(__file__).resolve().parents[2] / 'src' / 'assets' / 'sprites'
SIZE, FOOT = 512, 480

# 이름: (그리는 함수, 발끝 높이, 512 안에 담을 폭)
UNITS = {
    'dog-idle': (lambda r: c.dog(r, flash=False), 112, 300),
    'dog-worry': (lambda r: c.dog(r, flash=False, mood='sly'), 112, 300),
    'dog-win': (c.dog_joy, 128, 330),
    'dog-nap': (c.dog_nap, 78, 260),
    'cat': (c.cat, 75, 170),
    'owl': (c.owl, 77, 170),
    'chick': (c.chick, 62, 180),
    'mole': (c.mole, 78, 180),
    'sparrow': (c.sparrow, 66, 170),
    'worm': (c.worm, 76, 175),
}
ENEMIES = {
    'blanket': (c.blanket, 64, 190),
    'dust': (c.dust, 37, 98),
    'ramen': (c.ramen, 60, 175),
    'bug': (c.bug, 52, 172),
    'five-more-minutes': (c.alarm, 80, 200),
    'warm-blanket-king': (c.king, 84, 236),
}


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
    files = {name: svg(*spec) for name, spec in UNITS.items()}
    for name, (draw, foot, box) in ENEMIES.items():
        for element, colors in c.PALETTE.items():
            files[f'{name}-{element}'] = svg(lambda r: draw(r, *colors), foot, box)
    room = Vec()
    c.bedroom(room)
    files['bedroom'] = wrap(room, 420, 460)
    for name, text in files.items():
        (OUT / f'{name}.svg').write_text(text)
    print(f'{len(files)}개, {sum(map(len, files.values())) // 1024}KB')


main()
