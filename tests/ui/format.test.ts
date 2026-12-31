import { expect, test } from 'vitest'
import { ago, formatNumber, withObject } from '../../src/ui/format'

test.each([
  [0, '0'],
  [0.4, '0'],
  [999.9, '999'],
  [9400, '9,400'],
  [9999, '9,999'],
  [10_000, '1만'],
  [12_000, '1.2만'],
  [12_999, '1.2만'],
  [124_000, '12.4만'],
  [1_240_000, '124만'],
  [12_345_678, '1,234만'],
  [340_000_000, '3.4억'],
  [1.5e12, '1.5조'],
])('%d은 %s', (n, text) => {
  expect(formatNumber(n)).toBe(text)
})

test('받침이 있으면 을, 없으면 를을 붙인다', () => {
  expect(['새벽 합창', '도토리 저금통', '군고구마', '물걸레 대청소'].map(withObject)).toEqual(['‘새벽 합창’을', '‘도토리 저금통’을', '‘군고구마’를', '‘물걸레 대청소’를'])
})

test('지난 시간을 가장 큰 단위 하나로 말한다', () => {
  const minute = 60_000
  const shown = [0, minute - 1, minute, 59 * minute, 60 * minute, 1439 * minute, 1440 * minute, 72 * 60 * minute]
  expect(shown.map(ago)).toEqual(['방금', '방금', '1분 전', '59분 전', '1시간 전', '23시간 전', '1일 전', '3일 전'])
})
