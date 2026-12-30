import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

/** `vite build --mode single`: 인터넷 없이 파일 하나로 열어볼 수 있게 모두 index.html에 담는다. */
export default defineConfig(({ mode }) => {
  const single = mode === 'single'
  return {
    base: './',
    plugins: single ? [inlineEverything()] : [],
    build: single ? { outDir: 'dist-single', assetsInlineLimit: Number.MAX_SAFE_INTEGER } : {},
    test: { include: ['tests/**/*.test.ts'] },
  }
})

function inlineEverything(): Plugin {
  return {
    name: 'inline-everything',
    enforce: 'post',
    generateBundle(_, bundle) {
      const html = bundle['index.html']
      if (html?.type !== 'asset') throw new Error('index.html이 없다')
      let page = String(html.source).replace(/<script type="module".*?<\/script>|<link rel="stylesheet".*?>/g, '')
      for (const [name, file] of Object.entries(bundle)) {
        if (name === 'index.html') continue
        const put = (tag: string) => { page = page.replace('</body>', () => `${tag}</body>`) }
        if (file.type === 'chunk') put(`<script type="module">${file.code.replaceAll('</script', '<\\/script')}</script>`)
        else if (name.endsWith('.css')) put(`<style>${String(file.source)}</style>`)
        else throw new Error(`담지 못한 파일: ${name}`)
        delete bundle[name]
      }
      html.source = page
    },
  }
}
