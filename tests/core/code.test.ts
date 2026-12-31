import { expect, test } from 'vitest'
import { formatCode, makeCode, readCode } from '../../src/core/code'

test('코드는 헷갈리는 글자를 뺀 12자리다', () => {
  for (let i = 0; i < 200; i++) {
    const code = makeCode((n) => crypto.getRandomValues(new Uint8Array(n)))
    expect(code).toMatch(/^[2-9A-HJKMNP-TV-Z]{12}$/)
    expect(code).not.toMatch(/[01ILOU]/)
  }
})

test('어느 글자나 고르게 나온다', () => {
  let next = 0
  // 0부터 255까지 차례로 주면 남는 값(240~255)은 버리고 30글자가 똑같이 나와야 한다
  const count = new Map<string, number>()
  for (let i = 0; i < 20; i++) for (const c of makeCode((n) => Uint8Array.from({ length: n }, () => next++ % 256))) count.set(c, (count.get(c) ?? 0) + 1)
  expect(count.size).toBe(30)
  expect(new Set(count.values())).toEqual(new Set([8]))
})

test('보여 준 그대로 넣어도, 붙여 쓰거나 작은 글자로 써도 읽는다', () => {
  expect(formatCode('7K3QM9XR2HTW')).toBe('멍멍-7K3Q-M9XR-2HTW')
  for (const text of ['멍멍-7K3Q-M9XR-2HTW', '7k3qm9xr2htw', '  멍멍 7K3Q M9XR 2HTW\n', '7K3Q–M9XR–2HTW']) {
    expect(readCode(text), text).toBe('7K3QM9XR2HTW')
  }
})

test('코드가 아닌 것은 읽지 않는다', () => {
  for (const text of ['', '멍멍', '7K3Q-M9XR-2HT', '7K3Q-M9XR-2HTWW', '7K3Q-M9XR-2HT0', '7K3Q-M9XR-2HT!']) expect(readCode(text), text).toBeNull()
})
