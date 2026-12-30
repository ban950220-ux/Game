import type { ComponentChildren } from 'preact'
import { useEffect, useId, useRef } from 'preact/hooks'

interface Props {
  title: string
  children: ComponentChildren
  /** 없으면 안의 버튼으로만 닫을 수 있다 */
  onClose?: () => void
  class?: string
}

/** 화면 위에 뜨는 창. 떠 있는 동안 전투는 멈춘다. */
export function Dialog({ title, children, onClose, class: name = '' }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  /** 창 바깥을 누르기 시작했는지. 안에서 글을 끌다가 바깥에서 손을 뗀 것과 구별한다 */
  const pressedOutside = useRef(false)
  const id = useId()
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref} class={name} aria-labelledby={id}
      onCancel={(e) => {
        // 안에 있는 파일 고르기를 그만둔 신호도 여기로 온다
        if (e.target !== ref.current) return
        e.preventDefault()
        onClose?.()
      }}
      onClose={() => {
        // 다른 창으로 넘어가며 사라진 뒤에 늦게 온 신호다. 새로 뜬 창까지 닫지 않게 무시한다
        if (!ref.current) return
        // 뒤로 가기나 Esc를 거듭 누르면 브라우저가 창을 닫아 버린다. 닫을 수 없는 창이면 다시 연다
        if (onClose) onClose()
        else ref.current.showModal()
      }}
      onPointerDown={(e) => { pressedOutside.current = e.target === ref.current }}
      onClick={(e) => { if (e.target === ref.current && pressedOutside.current) onClose?.() }}
    >
      <div class="dialog-body">
        <h2 id={id}>{title}</h2>
        {children}
      </div>
    </dialog>
  )
}
