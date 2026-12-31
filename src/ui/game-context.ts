import { createContext } from 'preact'
import { useContext } from 'preact/hooks'
import type { Cloud, Remote } from '../app/cloud'
import type { Session } from '../app/session'
import type { SoundName } from '../app/sound'
import type { Store } from '../app/store'
import type { Action, Moment } from '../core/game'
import type { Pull } from '../core/gacha'
import type { GameState } from '../core/state'
import type { Gift } from '../data/milestones'
import type { MissionDef } from '../data/missions'
import type { DogLook } from '../view/sprites'

export type MenuId = 'upgrade' | 'team' | 'mission' | 'gacha'

export type Modal =
  | { kind: 'settings' | 'odds' | 'target' | 'mission-form' | 'cloud' | 'conflict' }
  | { kind: 'join'; code: string; found: Remote }
  | { kind: 'remove-mission'; mission: MissionDef }
  | { kind: 'pulls'; pulls: Pull[]; title: string }
  | { kind: 'gift'; gift: Gift; at: number }
  | { kind: 'import'; backup: GameState; rescue?: true }

export interface Game {
  store: Store
  state: GameState
  session: Session
  /** 이어하기를 쓸 수 없는 곳이면 null */
  cloud: Cloud | null
  look: DogLook
  at: Moment
  dispatch(action: Action): void
  show(modal: Modal | null): void
  play(sound: SoundName): void
  /** 전투 흐름이 바뀐 것을 화면에 알린다 */
  refresh(): void
}

export const GameContext = createContext<Game>(null!)
export const useGame = () => useContext(GameContext)
