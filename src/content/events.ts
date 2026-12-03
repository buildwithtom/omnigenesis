import { chapters as cosmos } from './chapters'
import { earthChapters } from './earth'

/** A scientific event may appear in more than one act or camera sequence.
 * Scene IDs select the presentation. Event IDs identify the chronology.
 */
export interface ChronologicalEvent {
  id:string
  yearsAgo:number
  endYearsAgo?:number
  confidence:string
  sources:readonly string[]
}
const earthEvents: ChronologicalEvent[]=earthChapters.map(c=>({
  id:c.id,yearsAgo:c.yearsAgo,endYearsAgo:c.endYearsAgo,confidence:c.evidenceType,sources:c.sources,
}))
const cosmicEvents: ChronologicalEvent[]=cosmos.filter(c=>c.id!=='earth' && c.id!=='unknown').map(c=>({
  id:c.id,yearsAgo:13.8e9-c.age,confidence:c.evidenceType,sources:c.sources,
}))
export const events=new Map([...cosmicEvents,...earthEvents].map(event=>[event.id,event]))
export function eventFor(sceneId:string) {
  return events.get(sceneId==='earth' ? 'world-is-born' : sceneId)
}
export const lifeHandoff=events.get('first-spark')!
