import {defineConfig} from 'vite'
import trip from './src/trip.json' with {type:'json'}

export default defineConfig({
  base: './',
  plugins: [{
    name: 'legacy-day-links',
    generateBundle() {
      trip.days.forEach((_, i) => this.emitFile({
        type: 'asset', fileName: 'day' + String(i+1).padStart(2,'0') + '.html',
        source: '<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=./index.html#day'+(i+1)+'">'
      }))
    }
  }]
})
