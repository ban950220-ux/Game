/** 이어하기 코드에 쓰는 글자. 헷갈리는 0, 1, I, L, O, U는 뺐다 */
const LETTERS = '23456789ABCDEFGHJKMNPQRSTVWXYZ'
const LENGTH = 12
/** 이 값 이상은 버려야 모든 글자가 고르게 나온다 */
const FAIR = 256 - (256 % LETTERS.length)

/** random은 n개의 고른 바이트를 준다 */
export function makeCode(random: (n: number) => Uint8Array): string {
  let code = ''
  while (code.length < LENGTH) {
    for (const byte of random(LENGTH - code.length)) if (byte < FAIR) code += LETTERS[byte % LETTERS.length]
  }
  return code
}

export const formatCode = (code: string): string => `멍멍-${code.match(/.{4}/g)!.join('-')}`

/** 사람이 넣은 글에서 코드를 읽는다. 코드가 아니면 null */
export function readCode(text: string): string | null {
  const code = text.replace(/^\s*멍멍/, '').replace(/[\s\-–—]/g, '').toUpperCase()
  return code.length === LENGTH && [...code].every((c) => LETTERS.includes(c)) ? code : null
}
