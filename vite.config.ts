import { defineConfig } from 'vite'

// Real directory entries work on static hosts, including project subpaths.
export default defineConfig({
  base: './',
  plugins: [{
    name: 'chapter-entries',
    enforce: 'post',
    generateBundle(_,bundle) {
      const shell=bundle['index.html']
      if (shell?.type !== 'asset') return
      for(const chapter of ['cosmos','earth']) {
        this.emitFile({type:'asset',fileName:chapter+'/index.html',source:String(shell.source).replaceAll('./assets/', '../assets/')})
      }
    },
  }],
})
