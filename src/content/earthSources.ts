import type { Source } from './sources'

const verified = '2026-11-30'

export const earthSources: Record<string, Source> = {
  lunarOrigin: {
    title: 'NASA · Moon Formation',
    url: 'https://science.nasa.gov/moon/formation/',
    verified,
  },
  hadeanImpacts: {
    title: 'Marchi et al. · How impacts reshaped the Hadean crust',
    url: 'https://doi.org/10.1038/nature13539',
    published: '2014',
    verified,
  },
  zirconWater: {
    title: 'Wilde et al. · Evidence for early crust and water in a 4.4-billion-year-old zircon',
    url: 'https://doi.org/10.1038/35051550',
    published: '2001',
    verified,
  },
  waterSources: {
    title: 'NASA · Tracing the origins of Earth’s water',
    url: 'https://science.nasa.gov/solar-system/comets/nasa-led-team-links-comet-water-to-earths-oceans/',
    published: '2024-12-03',
    verified,
  },
  dresser: {
    title: 'Djokic et al. · Traces of life in ancient Australian hot springs',
    url: 'https://doi.org/10.1038/ncomms15263',
    published: '2017',
    verified,
  },
  ancientReef: {
    title: 'Allwood et al. · A stromatolite reef in early Australian seas',
    url: 'https://doi.org/10.1038/nature04764',
    published: '2006',
    verified,
  },
  iron: {
    title: 'Smithsonian National Museum of Natural History · Early Life on Earth',
    url: 'https://naturalhistory.si.edu/education/teaching-resources/life-science/early-life-earth-animal-origins',
    verified,
  },
  oxygenRise: {
    title: 'Poulton et al. · Fluctuations in early atmospheric oxygen',
    url: 'https://doi.org/10.1038/s41586-021-03393-7',
    published: '2021',
    verified,
  },
  cryogenian: {
    title: 'Hoffman et al. · Snowball Earth climate dynamics and Cryogenian geology',
    url: 'https://escholarship.org/uc/item/4qn645ch',
    published: '2017',
    verified,
  },
  pangaea: {
    title: 'USGS · What was Pangea?',
    url: 'https://www.usgs.gov/faqs/what-was-pangea',
    verified,
  },
  paleoCoasts: {
    title: 'Kocsis & Scotese · PaleoMAP reconstructions of ancient coastlines',
    url: 'https://zenodo.org/records/7828387',
    published: '2023',
    verified,
  },
}
