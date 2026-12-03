import type { Chapter } from './chapters'

export interface EarthChapter extends Chapter {
  /** Approximate position on the chronology, in years before present. */
  yearsAgo: number
  /** Younger bound for an episode that spans a stated interval. */
  endYearsAgo?: number
}

// The age inherited from Act I uses its 13.8-billion-year cosmic clock.
// Pacing weights and camera time are editorial choices, independent of ages.
const scenes: Omit<EarthChapter, 'age'>[] = [
  {
    id: 'before-earth', title: 'Before Earth', time: 'About 4.6 billion years ago',
    yearsAgo: 4.6e9, weight: 1.2,
    narrative: 'Before there was a world, there was dust.',
    description: 'Around the young Sun, grains collided inside a disc of gas and dust. Some stuck together. As rocky bodies grew, their gravity drew in more material.',
    uncertainty: 'Meteorites preserve some of the first solids in the Solar System. The flight through the disc compresses the distances and the time it took to build a planet.',
    evidenceType: 'Accretion model', sources: ['disk', 'earth'],
  },
  {
    id: 'world-is-born', title: 'A World Is Born', time: 'About 4.54 billion years ago',
    yearsAgo: 4.54e9, weight: 1.12,
    narrative: 'From the remnants of ancient stars, a world began to take shape.',
    description: 'Rock struck rock and the energy of collision became heat. In the growing planet, dense metal sank to form a core while lighter silicates gathered above it.',
    uncertainty: 'Lead isotopes from meteorites help date Earth’s assembly. The familiar age of 4.54 billion years describes a process that took millions of years.',
    evidenceType: 'Meteorite isotope dating', sources: ['earth', 'core', 'impacts'],
  },
  {
    id: 'great-collision', title: 'The Great Collision', time: 'About 4.5 billion years ago',
    yearsAgo: 4.50e9, weight: 1.65,
    narrative: 'From a collision of worlds, a companion was born.',
    description: 'In a leading hypothesis, a roughly Mars-sized body called Theia struck the young Earth. Hot material entered orbit. In one family of models, the Moon grew from this debris.',
    uncertainty: 'Lunar rocks and orbital dynamics constrain the giant-impact hypothesis. The angle of approach, the amount of mixing and the time the Moon took to assemble remain open questions.',
    evidenceType: 'Giant-impact hypothesis', sources: ['lunarOrigin'],
  },
  {
    id: 'hadean-earth', title: 'The Hadean Earth', time: 'Early in the Hadean',
    yearsAgo: 4.45e9, weight: 1.08,
    narrative: 'A skin of stone formed over the fire.',
    description: 'As the planet shed heat into space, molten rock crystallised at the surface. New impacts could melt or bury crust that had only just formed.',
    uncertainty: 'Very little crust survives from the Hadean. The glowing landscape imagines an early interval of cooling. Conditions changed considerably over the rest of the eon.',
    evidenceType: 'Impact and cooling models', sources: ['hadeanImpacts', 'impacts', 'zirconWater'],
  },
  {
    id: 'birth-of-oceans', title: 'The Birth of Oceans', time: 'Possibly as early as 4.4 billion years ago',
    yearsAgo: 4.4e9, weight: 1.45,
    narrative: 'The fire slowly surrendered to water.',
    description: 'As temperatures fell, atmospheric water vapour could condense and collect on rock. Oxygen isotopes in an ancient Australian zircon suggest that liquid water had already altered crust near the surface.',
    uncertainty: 'One crystal cannot tell us the depth of that water or the outline of an ocean. Scientists are still tracing how much water Earth inherited as it grew and how much arrived later.',
    evidenceType: 'Zircon isotope evidence', sources: ['zirconWater', 'waterSources'],
  },
  {
    id: 'world-without-life', title: 'A World Without Life', time: 'Before the earliest clear traces of life',
    yearsAgo: 4.0e9, weight: 1,
    narrative: 'Waves broke against a shore of bare stone.',
    description: 'Imagine an ocean lapping at volcanic rock. The shoreline is bare. Above it, the air holds little free oxygen. The earliest landscapes are especially difficult to recover from the few rocks that survive.',
    uncertainty: 'This imagined shoreline shows conditions before life widely transformed the planet. The geological record cannot establish whether microbes already lived somewhere on Earth at this moment.',
    evidenceType: 'Illustrative shoreline', sources: ['impacts', 'zirconWater', 'iron'],
  },
  {
    id: 'first-spark', title: 'The First Spark', time: 'Life by about 3.5 billion years ago',
    yearsAgo: 3.5e9, weight: 1.24,
    narrative: 'And somewhere in this ancient world, matter became life.',
    description: 'In Western Australia, layered rocks preserve evidence of microbial communities about 3.5 billion years ago. Nearby, younger reefs preserve the shapes of ancient microbial mats that grew in shallow seas.',
    uncertainty: 'The oldest surviving traces give a minimum age for life. Earlier candidates remain debated. The layered mat in this reconstruction represents an early microbial community. Its birthplace and first appearance are unknown.',
    evidenceType: 'Microbial deposits', sources: ['dresser', 'ancientReef', 'iron'],
  },
  {
    id: 'oxygen-revolution', title: 'The Oxygen Revolution', time: 'About 2.4 billion years ago',
    yearsAgo: 2.4e9, weight: 1.1,
    narrative: 'A waste gas from tiny cells began to change the sky.',
    description: 'Photosynthetic microbes released oxygen. Some reacted with dissolved iron, forming minerals that settled on the seafloor. Eventually oxygen also accumulated in the atmosphere.',
    uncertainty: 'Sulfur isotopes record a long, uneven rise in oxygen. Seas and air changed at different rates, and atmospheric oxygen remained well below its modern level for much of Earth’s history.',
    evidenceType: 'Iron deposits and sulfur isotopes', sources: ['iron', 'oxygenRise'],
  },
  {
    id: 'frozen-planet', title: 'The Frozen Planet', time: 'About 720–635 million years ago',
    yearsAgo: 720e6, endYearsAgo: 635e6, weight: 1.18,
    narrative: 'Ice found its way to the tropics.',
    description: 'Twice during the Cryogenian, ice sheets reached low latitudes. Glacial deposits preserve the debris they carried. Magnetism in ancient rocks helps place those deposits near the equator.',
    uncertainty: 'Snowball Earth is an interpretation of this evidence. The two glaciations were separated by a warmer interval. How much open ocean persisted at their peaks remains debated.',
    evidenceType: 'Glacial deposits and palaeomagnetism', sources: ['cryogenian'],
  },
  {
    id: 'restless-planet', title: 'The Restless Planet', time: 'About 400–100 million years ago',
    yearsAgo: 400e6, endYearsAgo: 100e6, weight: 1.45,
    narrative: 'Mountain chains met. An ocean opened between them.',
    description: 'Continents carried on tectonic plates collided. By about 300 million years ago, much of Earth’s land lay together in Pangaea. Around 200 million years ago it began to split apart, opening new ocean basins.',
    uncertainty: 'The coastlines come from published PaleoMAP reconstructions. Between sampled ages the coastlines are interpolated. Relief and colours are illustrative. Sea-level change also reshaped these shores.',
    evidenceType: 'Palaeogeographic reconstruction', sources: ['pangaea', 'paleoCoasts'],
  },
]

export const earthChapters: EarthChapter[] = scenes.map(scene => ({
  ...scene,
  age: 13.8e9 - scene.yearsAgo,
}))
