import './styles/main.css'
import { chapters as cosmosChapters } from './content/chapters'
import { chaptersFor, earthIndex, editionAt } from './content/journey'
import { earthTimeAt } from './engine/geological-time'
import { Score } from './audio/score'
import { Instrument } from './app/panel'
import { clamp, damp, ease, makeTimeline } from './engine/timeline'
import { QualityControl, type Quality } from './engine/quality'
import type { CosmosRenderer } from './engine/renderer'
import { Caption } from './visuals/caption'

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const stage = el('stage')
const canvas = el<HTMLCanvasElement>('cosmos')
const origin = el('origin')
const begin = el<HTMLButtonElement>('begin')
const captionLink = el<HTMLButtonElement>('caption-link')
const sound = el<HTMLButtonElement>('sound')
const edition=editionAt(location.pathname)
const chapters=chaptersFor(edition)
const timeline = makeTimeline(chapters)
const cosmosTimeline=makeTimeline(cosmosChapters)
const cosmosTotal=cosmosTimeline.total
// Reserve the original opening's scroll distance within the first Earth scene.
// Entering Earth from Cosmos already has its own continuous visual transition.
const introFraction=edition==='earth' ? cosmosChapters[0].weight/chapters[0].weight : 0
const introEnd=introFraction ? timeline.at(0,introFraction) : timeline.starts[1]
const score = new Score()
const quality = new QualityControl()
const caption = new Caption(document.querySelector('.caption')!, captionLink, el<HTMLCanvasElement>('letter-dust'))
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)')

function readSetting(key: string) {
  try { return localStorage.getItem('omni-' + key) } catch { return null }
}
function saveSetting(key: string, value: string) {
  try { localStorage.setItem('omni-' + key, value) } catch { /* Private browsing. */ }
}
let reduced = readSetting('motion') === null ? motionPreference.matches : readSetting('motion') === 'true'
let autoplay = readSetting('autoplay') !== 'false'
score.enabled = readSetting('sound') === 'true'
const savedQuality = readSetting('quality')
if (savedQuality && ['High','Balanced','Low','Auto'].includes(savedQuality)) quality.mode = savedQuality as Quality

let renderer: CosmosRenderer | undefined
let target = 0, rendered = 0, distance = 1
let lastTime = 0, ambient = 0, lastInput = -Infinity
let request = 0, dirty = true, failedAudio = false
let currentIndex = -1, ending = false
let gestureStart = 0, direction = 0, flingOrigin = -1
let released = false
const frame = {index:0, local:0, mix:0}
history.scrollRestoration = 'manual'
function sceneFromHash() {
  const id=location.hash.slice(1)
  const index=chapters.findIndex(c=>c.id===id)
  return index<0 && id==='earth' ? chapters.findIndex(c=>c.id==='world-is-born') : index
}
function restorePosition() {
  const state=history.state
  if(!Number.isFinite(state?.omniProgress)) return 0
  if(state.omniPacing===2 && edition==='journey') {
    const old=cosmosTimeline.evaluate(state.omniProgress)
    const id=cosmosChapters[old.index].id
    const index=chapters.findIndex(c=>c.id===(id==='earth'?'world-is-born':id))
    return timeline.at(index,old.local)
  }
  return state.omniEdition===edition ? clamp(state.omniProgress) : 0
}
const savedPosition=restorePosition()
function rememberPosition() {
  history.replaceState({...history.state, omniEdition:edition, omniProgress:clamp(scrollY / distance)}, '')
}

function entryPoint(index: number) {
  return chapters[index].entry ?? (chapters[index].id === 'unknown' ? 0 : .38)
}
function jump(index: number, local = entryPoint(index), interpolate = false) {
  direction = 0
  if (interpolate && index !== currentIndex && !reduced) caption.depart()
  window.scrollTo({top: (local===0 ? Math.ceil : Math.round)(timeline.at(index, local) * distance), behavior:'instant'})
  target = clamp(scrollY / distance)
  if (!interpolate || reduced) rendered = target
  rememberPosition()
  invalidate()
}
function replay(index: number) {
  rendered = timeline.at(index)
  currentIndex = -1 // Re-enter even when the same sentence is already on screen.
  jump(index, reduced ? entryPoint(index) : .69, true)
}
function next() {
  if (introFraction && currentIndex===0 && frame.local<introFraction) jump(0,entryPoint(0),true)
  else if (currentIndex >= chapters.length - 1) jump(currentIndex, 1, true)
  else jump(currentIndex + 1, undefined, true)
}
function syncSound() {
  sound.disabled = failedAudio
  sound.setAttribute('aria-pressed', String(!failedAudio && score.enabled))
  sound.title = failedAudio ? 'Sound unavailable' : score.enabled ? 'Mute soundtrack' : 'Play soundtrack'
}
function startSound() {
  if (failedAudio || !score.enabled || score.playing) return
  void score.start().then(() => {
    score.visibility(rendered)
    const planet=earthIndex.get(chapters[frame.index].id)
    score.soundscape(planet===undefined ? -1 : planet+frame.local)
  }).catch(error => {
    if (error?.name === 'NotAllowedError') return // Retry on the next user activation.
    failedAudio = true
    syncSound()
  })
}
function toggleSound() {
  score.enabled = !score.enabled
  saveSetting('sound', String(score.enabled))
  score.visibility(rendered)
  syncSound()
  if (score.enabled) startSound()
}
const instrument = new Instrument({
  index: () => Math.max(0, currentIndex),
  currentTime:()=>{
    const index=earthIndex.get(chapters[frame.index].id)
    return index===undefined ? chapters[frame.index].time : earthTimeAt(index,frame.local,frame.index===chapters.length-1)
  },
  jump: i => { currentIndex = -1; jump(i) },
  replay,
  sound: () => score.enabled && !failedAudio, audioUnavailable: () => failedAudio, toggleSound,
  motion: () => reduced,
  toggleMotion: () => { reduced = !reduced; saveSetting('motion', String(reduced)); resetIdle(); invalidate() },
  autoplay: () => autoplay,
  toggleAutoplay: () => { autoplay = !autoplay; saveSetting('autoplay', String(autoplay)); resetIdle() },
  quality: () => quality.mode,
  setQuality: q => { quality.mode = q; saveSetting('quality',q); renderer?.resize(quality.active); invalidate() },
},chapters,edition)
let idleTimer: number | undefined
let autoAdvancing = false
function armAutoplay(delay: number) {
  window.clearTimeout(idleTimer)
  if (!autoplay || reduced || instrument.isOpen || document.hidden) return
  idleTimer = window.setTimeout(() => {
    if (instrument.isOpen || document.hidden || ending) return
    autoAdvancing = true
    next()
  }, delay)
}
function resetIdle(stopAtVisible = true) {
  if (autoAdvancing && stopAtVisible && rendered !== target) {
    window.scrollTo({top:Math.round(rendered * distance), behavior:'instant'})
    target = rendered = clamp(scrollY / distance)
    invalidate()
  }
  autoAdvancing = false
  armAutoplay(30_000)
}
el<HTMLDialogElement>('instrument').addEventListener('close', () => { resetIdle(); invalidate() })
for (const event of ['wheel','pointerdown','pointermove','keydown','click']) {
  window.addEventListener(event, () => resetIdle(), {capture:true, passive:true})
}
syncSound()
startSound()
for (const event of ['pointerup','click','keydown','touchend']) {
  window.addEventListener(event, startSound, {passive:true})
}
begin.addEventListener('click', next)
sound.addEventListener('click', () => { void toggleSound() })
captionLink.addEventListener('click', () => instrument.open('Evidence', captionLink))
window.addEventListener('keydown', e => {
  if (instrument.isOpen || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
  switch (e.key) {
    case 'Home': e.preventDefault(); jump(0,0); break
    case 'End': e.preventDefault(); jump(chapters.length - 1, 1); break
    case 'ArrowRight': e.preventDefault(); next(); break
    case 'ArrowLeft':
      e.preventDefault()
      if (currentIndex > 0) jump(currentIndex - 1)
      else jump(0,0)
      break
  }
})
motionPreference.addEventListener('change', () => {
  if (readSetting('motion') === null) { reduced = motionPreference.matches; resetIdle(); invalidate() }
})
document.fonts.ready.then(() => { caption.invalidate(); invalidate() })

let diagnostic: HTMLElement | undefined
if (import.meta.env.DEV && new URLSearchParams(location.search).has('diagnostics')) {
  diagnostic = document.createElement('output')
  diagnostic.id = 'diagnostics'
  stage.append(diagnostic)
}

function updatePosition() {
  timeline.evaluate(rendered, frame)
  const {index, local, mix} = frame
  const chapter = chapters[index]
  const done = index === chapters.length - 1 && local >= .91
  ending = done
  const earthIntro=index===0 && local<introFraction
  const opening=chapter.id==='unknown' || earthIntro
  if (index !== currentIndex || opening!==stage.classList.contains('opening')) {
    currentIndex = index
    stage.dataset.scene = chapter.id
    const earth=earthIndex.has(chapter.id)
    stage.classList.toggle('opening', opening)
    stage.dataset.act=earth?'earth':'cosmos'
    document.title=earth ? chapter.title+' · Earth — OmniGenesis' : 'OmniGenesis — The History of Everything'
    if(earth) {
      const still=new URL(`./visuals/stills/${chapter.id}.webp`,import.meta.url)
      el('earth-fallback').style.setProperty('--still',`url("${still.href}")`)
    }
    origin.hidden = !opening
    captionLink.setAttribute('aria-label', chapter.narrative + ' Read evidence.')
    caption.setText(opening ? '' : chapter.narrative)
    el('announce').textContent = chapter.title + '. ' + chapter.time + '. ' + chapter.description
  }
  const planet=earthIndex.get(chapter.id)
  begin.hidden = !opening
  if (opening) {
    const progress=earthIntro ? local/introFraction : local
    const reveal=earthIntro ? ease((progress-.025)/.975) : mix
    origin.style.opacity = String(1 - reveal)
    begin.style.opacity = String(1 - .65 * ease((progress - .77) / .23))
    if(earthIntro) stage.style.setProperty('--scene-opacity',String(reveal))
  } else if(introFraction) {
    stage.style.removeProperty('--scene-opacity')
  }
  stage.dataset.reduced = String(reduced)
  score.update(rendered)
  score.soundscape(planet===undefined ? -1 : planet+local)
}

function tick(now: number) {
  request = 0
  const interval = lastTime ? (now - lastTime) / 1000 : 1 / 60
  const dt = Math.min(.08, interval)
  const changed = rendered !== target || dirty
  if (changed) {
    const leavingOpening = rendered < introEnd && target >= introEnd
    rendered = reduced ? target : damp(rendered, target, dt, (leavingOpening ? .026 : .018)*cosmosTotal/timeline.total)
    updatePosition()
  }
  if (autoAdvancing && rendered === target) {
    autoAdvancing = false
    if (!ending) armAutoplay(9_000)
  }
  const animate = !reduced && !instrument.isOpen && canvas.dataset.renderer === 'webgl' && (!stage.classList.contains('opening') || frame.local > .025)
  if (animate) {
    ambient += dt
    if (lastTime && quality.sample(interval)) renderer?.resize(quality.active)
  }
  if (animate || changed) renderer?.render(frame, reduced, ambient)
  const travelling = now - lastInput < 230 || Math.abs(target-rendered) > .001
  if (travelling && released && !reduced &&
      ((direction > 0 && frame.local > .72) || (direction < 0 && frame.local < .25))) caption.depart()
  const lettering = caption.advance(instrument.isOpen ? 0 : dt, reduced)
  dirty = false
  if (diagnostic) diagnostic.textContent = `${(interval*1000).toFixed(1)} ms · ${Math.round(1/interval)} fps · ${renderer?.draws ?? 0} draws · ${quality.active}`
  if (!document.hidden && !instrument.isOpen && (rendered !== target || animate || lettering)) {
    lastTime = now
    schedule()
  } else lastTime = 0
}
function schedule() {
  if (!request && !document.hidden) request = requestAnimationFrame(tick)
}
function invalidate() { dirty = true; schedule() }

function resize(first = false) {
  if (first) {
    const existing = history.state?.omniPacing === 3 && history.state.omniEdition===edition ? history.state.omniDistance : 0
    distance = Number.isFinite(existing) && existing > 0 ? existing : Math.round(Math.max(520,innerHeight)*timeline.total*2.2)
    history.replaceState({...history.state,omniEdition:edition,omniDistance:distance,omniPacing:3},'')
  }
  el('scroll-space').style.setProperty('--journey-distance', distance + 'px')
  target = clamp(scrollY / distance)
  if (first) rendered = target
  caption.invalidate()
  renderer?.resize(quality.active)
  invalidate()
}
resize(true)
if (savedPosition > 0) {
  window.scrollTo({top:Math.round(distance * savedPosition),behavior:'instant'})
  target = rendered = clamp(scrollY / distance)
}
if (sceneFromHash()>=0 && !savedPosition) jump(sceneFromHash())
window.addEventListener('hashchange',()=>{const i=sceneFromHash();if(i>=0) jump(i)})
updatePosition()
window.addEventListener('resize', () => resize())
window.addEventListener('touchstart', () => { direction = 0 }, {passive:true})
window.addEventListener('scroll', () => {
  const now = performance.now()
  let position = clamp(scrollY / distance)
  const change = position - target
  if (change === 0) return // Includes the event from our own scroll correction.
  resetIdle(false)
  const sign = Math.sign(change)
  const pending = target - rendered
  if (now - lastInput > 230 || sign !== direction) {
    direction = sign
    flingOrigin = -1
    gestureStart = target
    released = false
  }
  if (!reduced && Math.abs(pending) > .008 && change * pending < 0) {
    gestureStart = rendered
    position = clamp(rendered + change)
  }
  // Once input runs a second ahead of the image, keep this stroke's momentum
  // in the adjacent chapter. A continuous slow scroll can cross any boundary.
  if (flingOrigin < 0 && Math.abs(position - rendered) > .018) flingOrigin = frame.index
  const neighbour = flingOrigin + sign
  if (flingOrigin >= 0 && neighbour >= 0 && neighbour < chapters.length) {
    const landing = timeline.at(neighbour, entryPoint(neighbour))
    position = sign > 0 ? Math.min(position, landing) : Math.max(position, landing)
  }
  const pixels = Math.round(position * distance)
  if (Math.abs(scrollY - pixels) >= 1) window.scrollTo({top:pixels, behavior:'instant'})
  position = clamp(scrollY / distance)
  if (!released && !reduced && Math.abs(position - gestureStart) * distance >= 64) {
    caption.depart()
    released = true
  }
  lastInput = now
  target = position
  schedule()
}, {passive:true})
window.addEventListener('scrollend', rememberPosition)
window.addEventListener('pageshow', () => { target = clamp(scrollY / distance); rendered = target; resetIdle(); invalidate() })
document.addEventListener('visibilitychange', () => {
  resetIdle()
  score.visibility(rendered)
  if (document.hidden) { cancelAnimationFrame(request); request = 0; lastTime = 0 }
  else { startSound(); invalidate() }
})
requestAnimationFrame(() => requestAnimationFrame(async () => {
  try {
    const {CosmosRenderer} = await import('./engine/renderer')
    renderer = new CosmosRenderer(canvas, chapters.map(c => c.id), invalidate)
    renderer.resize(quality.active)
  } catch {
    canvas.hidden = true
    canvas.dataset.renderer = 'fallback'
  }
  invalidate()
}))
window.addEventListener('pagehide', e => {
  window.clearTimeout(idleTimer)
  rememberPosition()
  if (!e.persisted) { renderer?.dispose(); score.dispose() }
})
