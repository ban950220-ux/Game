const INK = '#2c1d3a'

export const Coin = () => (
  <svg class="ic" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="9.5" fill="#ffc93d" stroke={INK} stroke-width="2.6" />
    <path d="M9 8.5v7M9 8.5h4a2 2 0 010 4H9" fill="none" stroke="#a8642f" stroke-width="2.2" stroke-linecap="round" />
  </svg>
)

export const Gem = () => (
  <svg class="ic" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6 4h12l4 6-10 11L2 10z" fill="#6fd3ff" stroke={INK} stroke-width="2.4" stroke-linejoin="round" />
    <path d="M6.5 9.5h5l-2-3.5z" fill="#e4f8ff" />
  </svg>
)

export const Paw = ({ on = true }: { on?: boolean }) => (
  <svg class="paw" viewBox="0 0 48 48" data-on={on} aria-hidden="true">
    <ellipse cx="24" cy="33" rx="13" ry="11" />
    <ellipse cx="9" cy="21" rx="5" ry="6.4" /><ellipse cx="18" cy="12" rx="5" ry="6.4" />
    <ellipse cx="30" cy="12" rx="5" ry="6.4" /><ellipse cx="39" cy="21" rx="5" ry="6.4" />
  </svg>
)

export function Stars({ count, max = 5 }: { count: number; max?: number }) {
  return (
    <span class="stars" role="img" aria-label={`${count}성`}>
      {Array.from({ length: max }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" class={i < count ? 'on' : ''}>
          <path d="M12 2l3 6.8 7.2.7-5.5 4.8 1.7 7.2L12 17.7l-6.4 3.8 1.7-7.2L1.8 9.5 9 8.8z" />
        </svg>
      ))}
    </span>
  )
}

export const Lock = () => (
  <svg class="lock" viewBox="0 0 20 22" role="img" aria-label="잠김">
    <path d="M5 10V7a5 5 0 0110 0v3" fill="none" stroke="currentColor" stroke-width="2.6" />
    <rect x="2" y="10" width="16" height="11" rx="3" fill="currentColor" />
  </svg>
)

export const Gear = () => (
  <svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke={INK} stroke-linecap="round">
    <circle cx="12" cy="12" r="5.6" stroke-width="4" />
    <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" stroke-width="3.6" />
  </svg>
)

export const Expand = ({ wide }: { wide: boolean }) => (
  <svg class="ic" viewBox="0 0 24 24" aria-hidden="true">
    <path
      d={wide ? 'M10 4v6H4M14 20v-6h6' : 'M14 4h6v6M10 20H4v-6'} fill="none" stroke={INK} stroke-width="3.4"
      stroke-linecap="round" stroke-linejoin="round"
    />
  </svg>
)
