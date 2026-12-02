import { ease } from './timeline'

/** Artistic controls in scene units. None of these are geophysical measurements. */
type PlanetState = {
  cue:number;
  radius:number; magma:number; oceans:number; ice:number; haze:number; clouds:number;
  rotation:number; disc:number; oxidation:number; submersion:number; plates:number; volcanism:number
}
const keys = ['cue','radius','magma','oceans','ice','haze','clouds','rotation','disc','oxidation','submersion','plates','volcanism'] as const
// One set of poses along a continuous camera track. Radius is the apparent
// angular size in viewport-height units, including the atmospheric descent.
const poses: Record<string,PlanetState> = {
  'before-earth': {
    cue: 0, radius: .239, magma: .29, oceans: 0, ice: 0, haze: .25, clouds: .02,
    rotation: -.27, disc: 1, oxidation: 0, submersion: 0, plates: 0, volcanism: .27,
  },
  'world-is-born': {
    cue: 1, radius: .349, magma: .96, oceans: 0, ice: 0, haze: .58, clouds: .08,
    rotation: .09, disc: .14, oxidation: 0, submersion: 0, plates: 0, volcanism: 1,
  },
  'great-collision': {
    cue: 2, radius: .307, magma: .75, oceans: 0, ice: 0, haze: .55, clouds: .06,
    rotation: .32, disc: .03, oxidation: 0, submersion: 0, plates: 0, volcanism: .86,
  },
  'hadean-earth': {
    cue: 3, radius: .358, magma: .86, oceans: 0, ice: 0, haze: .93, clouds: .31,
    rotation: .67, disc: .02, oxidation: 0, submersion: 0, plates: 0, volcanism: .95,
  },
  'birth-of-oceans': {
    cue: 4, radius: .382, magma: .16, oceans: .64, ice: 0, haze: .85, clouds: .76,
    rotation: .97, disc: 0, oxidation: 0, submersion: 0, plates: 0, volcanism: .32,
  },
  'world-without-life': {
    cue: 5, radius: .55, magma: .035, oceans: .87, ice: 0, haze: .57, clouds: .35,
    rotation: 1.15, disc: 0, oxidation: 0, submersion: .43, plates: 0, volcanism: .22,
  },
  'first-spark': {
    cue: 6, radius: 1.54, magma: 0, oceans: .94, ice: 0, haze: .65, clouds: .28,
    rotation: 1.26, disc: 0, oxidation: 0, submersion: 1, plates: 0, volcanism: .05,
  },
  'oxygen-revolution': {
    cue: 7, radius: .36, magma: .01, oceans: .79, ice: 0, haze: .73, clouds: .41,
    rotation: 1.63, disc: 0, oxidation: .93, submersion: 0, plates: 0, volcanism: .08,
  },
  'frozen-planet': {
    cue: 8, radius: .365, magma: 0, oceans: .81, ice: .10, haze: .59, clouds: .3,
    rotation: 1.97, disc: 0, oxidation: .11, submersion: 0, plates: 0, volcanism: 0,
  },
  'restless-planet': {
    cue: 9, radius: .36, magma: 0, oceans: .74, ice: .09, haze: .66, clouds: .43,
    rotation: 4.58, disc: 0, oxidation: 0, submersion: 0, plates: 1, volcanism: .09,
  },
}
export const isPlanet = (id: string) => Object.hasOwn(poses,id)
export const newPlanetState = ():PlanetState => Object.fromEntries(keys.map(key=>[key,0])) as PlanetState
export function samplePlanet(id:string, next:string|undefined, local:number, out:PlanetState) {
  const from=poses[id], to=(next && poses[next]) || from
  const t=ease((local-.32)/.68)
  for (const key of keys) out[key] = (1-t)*from[key] + t*to[key]
  // Effect cue positions belong to the authored track, independent of menu order.
  out.cue=from.cue+((next && poses[next] ? to.cue : from.cue+1)-from.cue)*local
  if(id==='first-spark' && next==='oxygen-revolution') out.submersion=1-ease((local-.64)/.36)
  // Two Cryogenian glaciations, with open water between their peaks.
  if(id==='oxygen-revolution') out.ice=.10*ease((local-.95)/.05)
  if(id==='frozen-planet'){
    const first=ease(local/.17)*(1-ease((local-.36)/.09))
    const second=ease((local-.46)/.09)*(1-ease((local-.59)/.10))
    const thaw=ease((local-.69)/.31)
    out.ice=(1-thaw)*(.10+.86*Math.max(first,second))+.09*thaw
  }
  return out
}
