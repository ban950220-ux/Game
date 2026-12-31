import type { ItemKind } from '../data/items'

/**
 * 그림 규격: 투명 배경 512x512, 발끝이 (256, 480).
 * src/assets/sprites의 파일을 같은 이름으로 바꾸면 게임 그림이 바뀐다.
 */
export const SPRITE_FOOT = 480 / 512

const FILES = import.meta.glob<string>('../assets/sprites/*.svg', { eager: true, query: '?url', import: 'default' })

export function spriteUrl(name: string): string {
  const url = FILES[`../assets/sprites/${name}.svg`]
  if (!url) throw new Error(`없는 그림: ${name}`)
  return url
}

/** 강아지가 낀 총과 스카프 */
export interface DogLook {
  gun: ItemKind | null
  scarf: ItemKind | null
  /** 쿠션 무늬를 정하는 방석 */
  pad?: ItemKind | null
}

/** 장비에 맞는 강아지 그림들. 앞의 것부터 같은 자리에 겹쳐 그린다. */
export function dogLayers(mood: 'idle' | 'worry' | 'win' | 'nap', { gun, scarf }: DogLook): string[] {
  if (mood === 'nap') return ['dog-nap']
  if (mood === 'win') return ['dog-win', `dog-win-neck-${scarf ?? 'none'}`, 'dog-win-paws']
  return [`dog-${mood}`, `dog-neck-${scarf ?? 'none'}`, `dog-gun-${gun ?? 'bone-pistol'}`]
}

/** 겹친 그림을 img 하나로 보이게 한다. 맨 위 그림이 src, 나머지는 배경이다. */
export function layered(names: string[]): { src: string; style?: { background: string } } {
  const [top, ...under] = names.map(spriteUrl).reverse() as [string, ...string[]]
  if (under.length === 0) return { src: top }
  return { src: top, style: { background: under.map((url) => `url("${url}") center / contain no-repeat`).join(', ') } }
}

/** 그림에서 보이는 부분. 원래 폭과 높이를 각각 1로 본 비율이다 */
interface Box {
  left: number
  top: number
  width: number
  height: number
}

/** 그려 두는 그림의 수. 넘으면 가장 오래 쓰지 않은 것부터 버린다 */
const MAX_STAMPS = 480
/** 보이는 부분을 찾을 때 쓰는 그림 폭 */
const SCAN = 128

/** 겹쳐 그릴 그림 이름을 하나로 잇는 글자 */
export const PLUS = '+'

/**
 * SVG는 매번 그리면 느리므로, 쓸 크기로 한 번 그려 두고 다시 쓴다. 투명한 가장자리는 잘라 둔다.
 * 이름을 '+'로 이으면 앞의 것부터 겹쳐서 한 장으로 만들어 둔다.
 */
export class SpriteBank {
  private readonly ratios = new Map<string, number>()
  private readonly boxes = new Map<string, Box>()
  private readonly cache = new Map<string, HTMLCanvasElement>()

  constructor(private readonly images: Map<string, HTMLImageElement>) {}

  /** 왼쪽 위가 (x, y), 폭이 width가 되게 그린다. scale은 기준 크기 1이 화면 몇 점인지, white는 맞았을 때 번쩍이는 그림. */
  draw(ctx: CanvasRenderingContext2D, name: string, x: number, y: number, width: number, scale: number, white = false): void {
    const px = Math.max(1, Math.round(width * scale))
    const height = width * this.ratio(name)
    const box = this.box(name)
    const stamp = this.stamp(name, px, px * this.ratio(name), white)
    ctx.drawImage(stamp, x + box.left * width, y + box.top * height, box.width * width, box.height * height)
  }

  /**
   * 발끝을 (x, foot)에 두고 그린다. 늘어난 모습(squash)까지 미리 그려 두고 화면 점에 딱 맞게 붙여서, 적이 많아도 빠르다.
   * ctx에는 scale만 걸려 있어야 한다.
   */
  drawMany(ctx: CanvasRenderingContext2D, name: string, x: number, foot: number, width: number, scale: number, squash: number, white: boolean) {
    // 2%씩 늘어난다. 번쩍이는 순간은 짧아서 늘이지 않는다
    const stretch = white ? 1 : Math.round(squash * 50) / 50
    const w = Math.round((width * scale) / stretch)
    const h = Math.round(width * scale * stretch * this.ratio(name))
    const box = this.box(name)
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.drawImage(
      this.shrunk(name, w, h, white),
      Math.round(x * scale + (box.left - 0.5) * w), Math.round(foot * scale + (box.top - SPRITE_FOOT) * h),
    )
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
  }

  /** 화면을 덮는 배경을 (0, 0)부터 width x height로 늘려 그린다. 매 장면 그리는 큰 그림이라 화면 점에 딱 맞춰 붙인다. */
  drawRoom(ctx: CanvasRenderingContext2D, name: string, width: number, height: number, scale: number): void {
    const image = this.stamp(name, Math.ceil(width * scale), Math.ceil(height * scale), false)
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.drawImage(image, 0, 0)
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
  }

  /** 겹쳐 그릴 그림들. 아래에 깔리는 것부터 */
  private layersOf(name: string): HTMLImageElement[] {
    return name.split(PLUS).map((part) => {
      const image = this.images.get(part)
      if (!image) throw new Error(`없는 그림: ${part}`)
      return image
    })
  }

  /** 폭이 1일 때의 높이 */
  private ratio(name: string): number {
    let ratio = this.ratios.get(name)
    if (ratio === undefined) {
      const { naturalWidth, naturalHeight } = this.layersOf(name)[0]!
      ratio = naturalHeight / naturalWidth
      this.ratios.set(name, ratio)
    }
    return ratio
  }

  private box(name: string): Box {
    let box = this.boxes.get(name)
    if (!box) {
      box = findBox(this.layersOf(name), Math.round(SCAN * this.ratio(name)))
      this.boxes.set(name, box)
    }
    return box
  }

  /** 전체 크기가 width x height일 때의 보이는 부분. SVG를 바로 그린다 */
  private stamp(name: string, width: number, height: number, white: boolean): HTMLCanvasElement {
    return this.keep(`${name}|${width}|${height}|${white}`, () => {
      const box = this.box(name)
      const { canvas, ctx } = blank(box.width * width, box.height * height)
      for (const image of this.layersOf(name)) ctx.drawImage(image, -box.left * width, -box.top * height, width, height)
      if (white) {
        ctx.globalCompositeOperation = 'source-atop'
        ctx.fillStyle = 'rgba(255,255,255,.55)'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
      }
      return canvas
    })
  }

  /** stamp와 같지만, 두 배까지 큰 그림에서 줄여 만든다. 크기가 조금씩 다른 그림이 많이 필요할 때 SVG보다 훨씬 빠르다 */
  private shrunk(name: string, width: number, height: number, white: boolean): HTMLCanvasElement {
    return this.keep(`${name}|${width}|${height}|${white}|shrunk`, () => {
      const box = this.box(name)
      const big = 2 ** Math.ceil(Math.log2(width))
      const from = this.stamp(name, big, big * this.ratio(name), white)
      const { canvas, ctx } = blank(box.width * width, box.height * height)
      ctx.imageSmoothingQuality = 'medium'
      ctx.drawImage(from, 0, 0, box.width * width, box.height * height)
      return canvas
    })
  }

  private keep(key: string, make: () => HTMLCanvasElement): HTMLCanvasElement {
    const cached = this.cache.get(key)
    // 다시 넣어 가장 최근에 쓴 것으로 만든다
    if (cached) this.cache.delete(key)
    const canvas = cached ?? make()
    this.cache.set(key, canvas)
    if (this.cache.size > MAX_STAMPS) this.cache.delete(this.cache.keys().next().value!)
    return canvas
  }
}

function blank(width: number, height: number) {
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.ceil(width), height: Math.ceil(height) })
  return { canvas, ctx: canvas.getContext('2d')! }
}

/** 투명하지 않은 부분을 감싸는 네모를 찾는다. 가장자리가 깎이지 않게 한 점씩 남긴다. */
function findBox(images: HTMLImageElement[], height: number): Box {
  const { ctx } = blank(SCAN, height)
  for (const image of images) ctx.drawImage(image, 0, 0, SCAN, height)
  const { data } = ctx.getImageData(0, 0, SCAN, height)
  let left = SCAN, right = -1, top = height, bottom = -1
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] === 0) continue
    const x = ((i - 3) / 4) % SCAN
    const y = Math.floor((i - 3) / 4 / SCAN)
    left = Math.min(left, x)
    right = Math.max(right, x)
    top = Math.min(top, y)
    bottom = y
  }
  left = Math.max(0, left - 1)
  top = Math.max(0, top - 1)
  right = Math.min(SCAN, right + 2)
  bottom = Math.min(height, bottom + 2)
  return { left: left / SCAN, top: top / height, width: (right - left) / SCAN, height: (bottom - top) / height }
}

export async function loadSprites(): Promise<SpriteBank> {
  const images = await Promise.all(
    Object.entries(FILES).map(async ([path, url]) => {
      const image = new Image()
      image.src = url
      await image.decode()
      return [path.slice(path.lastIndexOf('/') + 1, -'.svg'.length), image] as const
    }),
  )
  return new SpriteBank(new Map(images))
}
