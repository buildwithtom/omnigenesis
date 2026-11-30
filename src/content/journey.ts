import { chapters as cosmosChapters, type Chapter } from './chapters'
import { lifeHandoff } from './events'
import { earthChapters } from './earth'

export const acts = [
  { id: 'cosmos', numeral: 'I', title: 'Cosmos' },
  { id: 'earth', numeral: 'II', title: 'Earth' },
] as const

// Cosmos's closing study and the second Earth scene describe the same event.
// Keep the original study in the independent Cosmos edition. In the continuous
// cut we follow the dust from the solar nebula through that event only once.
const handoff = earthChapters.findIndex(scene => scene.id === lifeHandoff.id)
export const continuous: Chapter[] = [...cosmosChapters.slice(0,-1), ...earthChapters.slice(0,handoff+1)]
export type Edition = 'journey' | typeof acts[number]['id']
export function editionAt(path: string): Edition {
  const part = path.replace(/\/index\.html$/,'').replace(/\/$/,'').split('/').pop()
  return acts.find(act => act.id === part)?.id ?? 'journey'
}
export function chaptersFor(edition: Edition): Chapter[] {
  return edition === 'earth' ? earthChapters : edition === 'cosmos' ? [...cosmosChapters,...earthChapters.slice(1,handoff+1)] : continuous
}
export const earthIndex = new Map(earthChapters.map((chapter,i) => [chapter.id,i]))
export function editionHref(edition: Edition, scene = '') {
  const path = location.pathname.replace(/(?:earth|cosmos)(?:\/index\.html|\/)?$/,'').replace(/index\.html$/,'')
  const base = path.endsWith('/') ? path : path + '/'
  return base + (edition === 'journey' ? '' : edition + '/') + (scene ? '#' + encodeURIComponent(scene) : '')
}
