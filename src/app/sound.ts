/** 소리 파일 없이 Web Audio로 짧은 효과음을 만든다. */
type Play = (ctx: BaseAudioContext, out: AudioNode, at: number) => void

interface Tone {
  type?: OscillatorType
  /** 시작과 끝의 높이(Hz) */
  from: number
  to?: number
  length: number
  volume: number
  delay?: number
}

function tone(ctx: BaseAudioContext, out: AudioNode, at: number, { type = 'triangle', from, to = from, length, volume, delay = 0 }: Tone) {
  const start = at + delay
  const osc = ctx.createOscillator()
  osc.type = type
  osc.frequency.setValueAtTime(from, start)
  osc.frequency.exponentialRampToValueAtTime(to, start + length)
  fade(ctx, osc, out, start, length, volume)
}

/** 뽀각거리는 소리. pitch가 높을수록 가볍게 들린다 */
function noise(ctx: BaseAudioContext, out: AudioNode, at: number, pitch: number, length: number, volume: number) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const source = ctx.createBufferSource()
  source.buffer = buffer
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = pitch
  source.connect(filter)
  fade(ctx, source, out, at, length, volume, filter)
}

/** 뚝 끊기면 딱 소리가 나므로 끝을 부드럽게 줄인다. */
function fade(
  ctx: BaseAudioContext, source: AudioScheduledSourceNode, out: AudioNode, at: number, length: number, volume: number,
  last: AudioNode = source,
) {
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(volume, at + Math.min(0.012, length / 4))
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
  last.connect(gain).connect(out)
  source.start(at)
  source.stop(at + length)
}

/** 음을 차례로 낸다. */
const melody = (notes: number[], step: number, volume: number, type?: OscillatorType): Play => (ctx, out, at) =>
  notes.forEach((from, i) => tone(ctx, out, at, { type, from, length: step * 2.2, volume, delay: i * step }))

export const SOUNDS = {
  shot: (ctx, out, at) => tone(ctx, out, at, { from: 620, to: 260, length: 0.06, volume: 0.09 }),
  pop: (ctx, out, at) => {
    tone(ctx, out, at, { type: 'sine', from: 340 + Math.random() * 160, to: 900, length: 0.08, volume: 0.16 })
    noise(ctx, out, at, 1800, 0.05, 0.12)
  },
  hurt: (ctx, out, at) => tone(ctx, out, at, { type: 'sine', from: 170, to: 80, length: 0.16, volume: 0.4 }),
  skill: (ctx, out, at) => tone(ctx, out, at, { type: 'sine', from: 420, to: 980, length: 0.16, volume: 0.13 }),
  level: melody([659, 880, 1175], 0.07, 0.22),
  boss: (ctx, out, at) => {
    for (const delay of [0, 0.22]) tone(ctx, out, at, { type: 'sawtooth', from: 150, to: 110, length: 0.2, volume: 0.2, delay })
  },
  won: melody([523, 659, 784, 1047], 0.12, 0.28),
  lost: melody([440, 370, 311], 0.18, 0.24, 'sine'),
  coin: melody([988, 1319], 0.05, 0.14, 'square'),
  gem: melody([784, 1175, 1568], 0.08, 0.26, 'sine'),
  open: (ctx, out, at) => {
    noise(ctx, out, at, 900, 0.18, 0.5)
    melody([587, 740, 880, 1175], 0.07, 0.2)(ctx, out, at + 0.12)
  },
  tap: (ctx, out, at) => tone(ctx, out, at, { type: 'sine', from: 520, to: 700, length: 0.05, volume: 0.16 }),
} satisfies Record<string, Play>

export type SoundName = keyof typeof SOUNDS

/** 같은 소리를 이보다 자주 내지 않는다(초). 적이 많아도 시끄럽지 않게 한다 */
const GAP: Partial<Record<SoundName, number>> = { shot: 0.11, pop: 0.07, hurt: 0.3, skill: 0.4, coin: 0.08 }

/** 브라우저는 사람이 한 번 누른 뒤에만 소리를 허락한다. 그래서 첫 누름에서 준비한다. */
export class Speaker {
  on = true
  private ctx: AudioContext | null = null
  private out: AudioNode | null = null
  private readonly playedAt = new Map<SoundName, number>()

  /** 누름을 기다리기 시작한다. 그만두는 함수를 돌려준다. */
  listen(): () => void {
    const wake = () => {
      if (!this.on || document.hidden) return
      if (!this.ctx) {
        this.ctx = new AudioContext()
        // 여러 소리가 겹쳐도 찢어지지 않게 누른다
        this.out = this.ctx.createDynamicsCompressor()
        this.out.connect(this.ctx.destination)
      }
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {})
    }
    const onVisible = () => {
      if (document.hidden) this.ctx?.suspend().catch(() => {})
      else wake()
    }
    addEventListener('pointerdown', wake)
    addEventListener('keydown', wake)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      removeEventListener('pointerdown', wake)
      removeEventListener('keydown', wake)
      document.removeEventListener('visibilitychange', onVisible)
      this.ctx?.close().catch(() => {})
      this.ctx = this.out = null
    }
  }

  play(name: SoundName): void {
    const { ctx, out } = this
    if (!this.on || !ctx || !out || ctx.state !== 'running') return
    const now = ctx.currentTime
    if (now - (this.playedAt.get(name) ?? -1) < (GAP[name] ?? 0.02)) return
    this.playedAt.set(name, now)
    SOUNDS[name](ctx, out, now)
  }
}
