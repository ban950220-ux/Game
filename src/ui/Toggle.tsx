export function Toggle({ label, on, disabled, onChange }: {
  label: string; on: boolean; disabled?: boolean; onChange(on: boolean): void
}) {
  return (
    <button type="button" class="switch" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)}>
      <i />
    </button>
  )
}

/** 여럿 중 하나를 고르는 줄. kind가 tab이면 아래 내용을 바꾸고, radio면 값을 고른다. */
export function Choice<T extends string>({ label, kind, options, value, onChange }: {
  label: string; kind: 'tab' | 'radio'; options: readonly (readonly [T, string])[]; value: T; onChange(value: T): void
}) {
  const state = kind === 'tab' ? 'aria-selected' : 'aria-checked'
  return (
    <div class={`choice ${kind}`} role={kind === 'tab' ? 'tablist' : 'radiogroup'} aria-label={label}>
      {options.map(([id, name]) => (
        <button type="button" key={id} role={kind} {...{ [state]: value === id }} onClick={() => onChange(id)}>{name}</button>
      ))}
    </div>
  )
}
