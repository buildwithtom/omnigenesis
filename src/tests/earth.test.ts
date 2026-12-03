import { expect,it } from 'vitest'
import { chaptersFor,continuous,editionAt } from '../content/journey'
import { earthChapters } from '../content/earth'
import { eventFor,lifeHandoff } from '../content/events'
import { earthSources } from '../content/earthSources'
import { sources } from '../content/sources'
import { formatTime, yearsAt } from '../engine/geological-time'
import { newPlanetState,samplePlanet } from '../engine/planet'

it('shares the early life and planetary formation events across editions',()=>{
  expect(eventFor('earth')).toBe(eventFor('world-is-born'))
  expect(continuous.at(-1)!.id).toBe(lifeHandoff.id)
  expect(chaptersFor('cosmos').at(-1)!.id).toBe(lifeHandoff.id)
  expect(chaptersFor('earth')).toHaveLength(10)
  for(const edition of ['earth','cosmos','journey'] as const) {
    const ages=chaptersFor(edition).flatMap(c=>eventFor(c.id)?.yearsAgo ?? [])
    expect(ages).toEqual([...ages].sort((a,b)=>b-a))
  }
  expect(editionAt('/exhibits/earth/index.html')).toBe('earth')
  expect(editionAt('/exhibits/cosmos')).toBe('cosmos')
})
it('keeps every Earth study traceable to sources',()=>{
  const all={...sources,...earthSources}
  for(const scene of earthChapters) for(const id of scene.sources) expect(all[id]?.url).toMatch(/^https:/)
})
it('joins all adjacent planetary poses exactly in both directions',()=>{
  for(let i=0;i<earthChapters.length-1;i++) {
    const a=earthChapters[i].id,b=earthChapters[i+1].id
    const state=newPlanetState()
    const middle={...samplePlanet(a,b,.63,state)}
    expect({...samplePlanet(a,b,1,state)}).toEqual(samplePlanet(b,undefined,0,newPlanetState()))
    expect(samplePlanet(a,b,.63,state)).toEqual(middle)
  }
})
it('formats geological intervals, confidence, calendar dates and speculative time',()=>{
  expect(formatTime({yearsAgo:4.54e9})).toBe('≈ 4.54 billion years ago')
  expect(formatTime({yearsAgo:720e6,endYearsAgo:635e6})).toBe('≈ 720–635 million years ago')
  expect(formatTime({yearsAgo:3.5e9,qualifier:'at-least'})).toContain('At least')
  expect(formatTime({yearsAgo:12000})).toContain('12 thousand')
  expect(formatTime({year:-44})).toBe('44 BCE')
  expect(formatTime({present:true})).toBe('Present day')
  expect(formatTime({futureYears:1e6})).toContain('Possible future')
  expect(yearsAt(4.6e9,4.54e9,0)).toBe(4.6e9)
  expect(yearsAt(4.6e9,4.54e9,1)).toBe(4.54e9)
})
