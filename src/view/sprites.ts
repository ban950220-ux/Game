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
}

/** 장비에 맞는 강아지 그림의 이름. 그 모습의 그림이 없으면 기본 그림을 쓴다. */
export function dogSprite(mood: 'idle' | 'worry' | 'win' | 'nap', { gun, scarf }: DogLook): string {
  const held = gun === 'snack-shotgun' && mood !== 'win' ? `-${gun}` : ''
  const name = `dog-${mood}${held}${scarf ? `-${scarf}` : ''}`
  return FILES[`../assets/sprites/${name}.svg`] ? name : `dog-${mood}`
}

export class SpriteBank {
  private readonly cache = new Map<string, HTMLCanvasElement>()

  constructor(private readonly images: Map<string, HTMLImageElement>) {}

  /** SVG는 매번 그리면 느리므로 쓸 크기로 한 번 그려 두고 다시 쓴다. white는 맞았을 때 번쩍이는 그림. */
  get(name: string, width: number, white = false): HTMLCanvasElement {
    const px = Math.max(8, Math.ceil(width / 8) * 8)
    const key = `${name}|${px}|${white}`
    const cached = this.cache.get(key)
    if (cached) return cached
    const image = this.images.get(name)
    if (!image) throw new Error(`없는 그림: ${name}`)
    const canvas = document.createElement('canvas')
    canvas.width = px
    canvas.height = Math.round((px * image.naturalHeight) / image.naturalWidth)
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    if (white) {
      ctx.globalCompositeOperation = 'source-atop'
      ctx.fillStyle = 'rgba(255,255,255,.55)'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
    }
    this.cache.set(key, canvas)
    return canvas
  }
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
