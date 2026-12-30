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
  const id = useId()
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref} class={name} aria-labelledby={id}
      onCancel={(e) => { e.preventDefault(); onClose?.() }}
      // 뒤로 가기나 Esc를 거듭 누르면 브라우저가 창을 닫아 버린다. 닫을 수 없는 창이면 다시 연다
      onClose={() => { if (onClose) onClose(); else if (ref.current?.isConnected) ref.current.showModal() }}
      onClick={(e) => { if (e.target === ref.current) onClose?.() }}
    >
      <div class="dialog-body">
        <h2 id={id}>{title}</h2>
        {children}
      </div>
    </dialog>
  )
}
