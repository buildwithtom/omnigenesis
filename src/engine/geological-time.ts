import { earthChapters } from '../content/earth'
import { ease } from './timeline'

export type GeologicalTime =
  | { yearsAgo: number; endYearsAgo?: number; qualifier?: 'approximate' | 'at-least' | 'possible' }
  | { year: number } | { present: true } | { futureYears: number }

function magnitude(years: number, scale: number) {
  return (years/scale).toLocaleString('en-US',{maximumFractionDigits:scale >= 1e9 ? 2 : 1})
}
function unit(years: number): [number,string] {
  if (years >= 1e9) return [1e9,'billion years']
  if (years >= 1e6) return [1e6,'million years']
  if (years >= 1e3) return [1e3,'thousand years']
  return [1,'years']
}
export function formatTime(date: GeologicalTime) {
  if ('present' in date) return 'Present day'
  if ('year' in date) return Math.abs(date.year) + (date.year < 0 ? ' BCE' : ' CE')
  if ('futureYears' in date) {
    const [scale,label]=unit(date.futureYears)
    return 'Possible future · '+magnitude(date.futureYears,scale)+' '+label+' from now'
  }
  const [scale,label]=unit(date.endYearsAgo ?? date.yearsAgo)
  const prefix=date.qualifier==='at-least'?'At least ':date.qualifier==='possible'?'Possibly ':'≈ '
  const end=date.endYearsAgo === undefined ? '' : '–'+magnitude(date.endYearsAgo,scale)
  return prefix+magnitude(date.yearsAgo,scale)+end+' '+label+' ago'
}
// Event anchors are independent of the amount of screen time they receive.
export function yearsAt(start:number, end:number, local:number, entry = .32) {
  return start + (end-start)*ease((local-entry)/(1-entry))
}

// The index reads the current geological time only when opened.
export function earthTimeAt(index:number, local:number, last:boolean) {
  const scene=earthChapters[index], next=earthChapters[index+1]
  let age=scene.yearsAgo
  if(scene.endYearsAgo!==undefined) {
    age=next && local>.68
      ? yearsAt(scene.endYearsAgo,next.yearsAgo,(local-.68)/.32,0)
      : yearsAt(scene.yearsAgo,scene.endYearsAgo,next ? local/.68 : local,0)
  } else if(!last && next) age=yearsAt(scene.yearsAgo,next.yearsAgo,local)
  const qualifier=scene.id==='birth-of-oceans' && local<.32 ? 'possible'
    : scene.id==='first-spark' && (last || local<.32) ? 'at-least' : 'approximate'
  return formatTime({yearsAgo:age,qualifier})
}
