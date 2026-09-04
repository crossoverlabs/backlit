import type { ProjectFixture } from '../../../types.ts'

/**
 * Societies and projects by locality. A seeded apartment, villa, townhouse,
 * office, or retail unit sits in one of these. Builder floors, houses, and
 * plots use a block and a street instead.
 */
export const projectFixtures: readonly ProjectFixture[] = [
  {
    areaSlug: 'dlf-phase-4',
    name: 'DLF Ridgewood Estate',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'dlf-phase-4',
    name: 'DLF Regency Park',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'dlf-phase-5',
    name: 'DLF The Crest',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'dlf-phase-5',
    name: 'DLF Park Place',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'dlf-phase-5',
    name: 'DLF The Belaire',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'dlf-phase-5',
    name: 'DLF The Magnolias',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'dlf-phase-5',
    name: 'DLF The Camellias',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'dlf-phase-5',
    name: 'DLF The Aralias',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'dlf-phase-3',
    name: 'DLF Cyber City',
    propertyTypes: ['office'],
  },
  {
    areaSlug: 'golf-course-road',
    name: 'DLF Pinnacle',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'golf-course-road',
    name: 'DLF The Summit',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'golf-course-road',
    name: 'The Palm Springs',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'golf-course-road',
    name: 'Vipul Belmonte',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'golf-course-road',
    name: 'Salcon The Verandas',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'golf-course-road',
    name: 'One Horizon Center',
    propertyTypes: ['office'],
  },
  {
    areaSlug: 'golf-course-road',
    name: 'DLF South Point Mall',
    propertyTypes: ['retail'],
  },
  {
    areaSlug: 'golf-course-extension-road',
    name: 'Ireo Grand Arch',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'golf-course-extension-road',
    name: 'M3M Golf Estate',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'golf-course-extension-road',
    name: 'Emaar Emerald Hills',
    propertyTypes: ['villa', 'apartment'],
  },
  {
    areaSlug: 'golf-course-extension-road',
    name: 'Tata Primanti',
    propertyTypes: ['apartment', 'townhouse'],
  },
  {
    areaSlug: 'golf-course-extension-road',
    name: 'Ireo Skyon',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'golf-course-extension-road',
    name: 'Paras Irene',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'golf-course-extension-road',
    name: 'M3M Urbana',
    propertyTypes: ['office', 'retail'],
  },
  {
    areaSlug: 'mg-road',
    name: 'DLF Beverly Park',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'mg-road',
    name: 'Unitech Heritage City',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'mg-road',
    name: 'MGF Metropolitan Mall',
    propertyTypes: ['retail', 'office'],
  },
  {
    areaSlug: 'sushant-lok-1',
    name: 'Vipul Orchid Gardens',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'south-city-1',
    name: 'Unitech South City 1',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'south-city-2',
    name: 'Unitech Fresco',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'south-city-2',
    name: 'Unitech Escape',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'south-city-2',
    name: 'Unitech Harmony',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'south-city-2',
    name: 'Unitech Uniworld Gardens',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'nirvana-country',
    name: 'Unitech Espace',
    propertyTypes: ['villa'],
  },
  {
    areaSlug: 'nirvana-country',
    name: 'Unitech Aspen Greens',
    propertyTypes: ['villa'],
  },
  {
    areaSlug: 'nirvana-country',
    name: 'Unitech The Close North',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'nirvana-country',
    name: 'Unitech The Close South',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'sohna-road',
    name: 'Central Park Resorts',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'sohna-road',
    name: 'Vipul Greens',
    propertyTypes: ['apartment'],
  },
  { areaSlug: 'sohna-road', name: 'Vatika City', propertyTypes: ['apartment'] },
  { areaSlug: 'sohna-road', name: 'Omaxe Nile', propertyTypes: ['apartment'] },
  {
    areaSlug: 'sohna-road',
    name: 'Tulip Orange',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'sohna-road',
    name: 'Malibu Towne',
    propertyTypes: ['villa', 'apartment'],
  },
  {
    areaSlug: 'sohna-road',
    name: 'Spaze iTech Park',
    propertyTypes: ['office'],
  },
  {
    areaSlug: 'sector-45',
    name: 'Uniworld City',
    propertyTypes: ['apartment'],
  },
  { areaSlug: 'sector-49', name: 'Vipul World', propertyTypes: ['apartment'] },
  {
    areaSlug: 'sector-49',
    name: 'Uppal Southend',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'sector-49',
    name: 'Orchid Island',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'sector-57',
    name: 'Orchid Petals',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'sector-57',
    name: 'Ansal Sushant Estate',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'palam-vihar',
    name: 'Ansal Palam Vihar',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'palam-vihar',
    name: 'Palam Corporate Plaza',
    propertyTypes: ['office', 'retail'],
  },
  {
    areaSlug: 'dwarka-expressway',
    name: 'Sobha City',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'dwarka-expressway',
    name: 'Godrej Meridien',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'dwarka-expressway',
    name: 'Hero Homes',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'dwarka-expressway',
    name: 'Signature Global Park',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'sector-102',
    name: 'Emaar Gurgaon Greens',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'sector-102',
    name: 'Emaar Imperial Gardens',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'sector-82',
    name: 'Vatika India Next',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'sector-82',
    name: 'Mapsko Casa Bella',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'sector-82',
    name: 'Vatika Lifestyle Homes',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'sector-84',
    name: 'DLF New Town Heights',
    propertyTypes: ['apartment'],
  },
  { areaSlug: 'sector-84', name: 'SS The Leaf', propertyTypes: ['apartment'] },
  {
    areaSlug: 'sector-84',
    name: 'Mapsko Paradise',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'sector-37d',
    name: 'Ramprastha City',
    propertyTypes: ['apartment'],
  },
  {
    areaSlug: 'sector-37d',
    name: 'Ramprastha Edge Towers',
    propertyTypes: ['apartment'],
  },
  { areaSlug: 'sector-37d', name: 'BPTP Spacio', propertyTypes: ['apartment'] },
]
