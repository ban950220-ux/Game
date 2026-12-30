import { pullGacha, type Pull } from '../core/gacha'
import { useGame } from './game-context'

/** 뽑고 결과 창을 띄운다. */
export function usePull(): (count: 1 | 10) => void {
  const { store, show, play } = useGame()
  return (count) => {
    let pulls: Pull[] = []
    store.update((s) => {
      const result = pullGacha(s, count)
      pulls = result.pulls
      return result.state
    })
    if (pulls.length === 0) return
    play('open')
    show({ kind: 'pulls', pulls, title: '뜯어 보니' })
  }
}
