export interface ArgentinaProvince {
  slug: string;
  name: string;
  cpaLetter: string;
  cpRanges: [number, number][];
}

export const CABA_PROVINCE_NAME = 'Ciudad Autónoma de Buenos Aires';

export const ARGENTINA_PROVINCES: ArgentinaProvince[] = [
  { slug: 'caba', name: CABA_PROVINCE_NAME, cpaLetter: 'C', cpRanges: [[1000, 1499]] },
  {
    slug: 'buenos-aires',
    name: 'Buenos Aires',
    cpaLetter: 'B',
    cpRanges: [
      [1600, 1999],
      [2700, 2999],
      [6000, 6299],
      [6400, 6799],
      [7000, 7699],
      [8000, 8199],
      [8500, 8509],
    ],
  },
  { slug: 'catamarca', name: 'Catamarca', cpaLetter: 'K', cpRanges: [[4700, 4799], [5340, 5349]] },
  { slug: 'chaco', name: 'Chaco', cpaLetter: 'H', cpRanges: [[3500, 3599], [3700, 3739]] },
  { slug: 'chubut', name: 'Chubut', cpaLetter: 'U', cpRanges: [[9000, 9299]] },
  {
    slug: 'cordoba',
    name: 'Córdoba',
    cpaLetter: 'X',
    cpRanges: [
      [2400, 2499],
      [2550, 2699],
      [5000, 5299],
      [5800, 5999],
      [6100, 6299],
    ],
  },
  { slug: 'corrientes', name: 'Corrientes', cpaLetter: 'W', cpRanges: [[3190, 3259], [3400, 3499]] },
  { slug: 'entre-rios', name: 'Entre Ríos', cpaLetter: 'E', cpRanges: [[2800, 2859], [3100, 3289]] },
  { slug: 'formosa', name: 'Formosa', cpaLetter: 'P', cpRanges: [[3600, 3699]] },
  { slug: 'jujuy', name: 'Jujuy', cpaLetter: 'Y', cpRanges: [[4500, 4699]] },
  { slug: 'la-pampa', name: 'La Pampa', cpaLetter: 'L', cpRanges: [[6300, 6399], [8200, 8299]] },
  { slug: 'la-rioja', name: 'La Rioja', cpaLetter: 'F', cpRanges: [[5300, 5399]] },
  { slug: 'mendoza', name: 'Mendoza', cpaLetter: 'M', cpRanges: [[5500, 5699]] },
  { slug: 'misiones', name: 'Misiones', cpaLetter: 'N', cpRanges: [[3300, 3399]] },
  { slug: 'neuquen', name: 'Neuquén', cpaLetter: 'Q', cpRanges: [[8300, 8399]] },
  { slug: 'rio-negro', name: 'Río Negro', cpaLetter: 'R', cpRanges: [[8320, 8539]] },
  { slug: 'salta', name: 'Salta', cpaLetter: 'A', cpRanges: [[4400, 4599]] },
  { slug: 'san-juan', name: 'San Juan', cpaLetter: 'J', cpRanges: [[5400, 5499]] },
  { slug: 'san-luis', name: 'San Luis', cpaLetter: 'D', cpRanges: [[5700, 5799], [5880, 5889]] },
  { slug: 'santa-cruz', name: 'Santa Cruz', cpaLetter: 'Z', cpRanges: [[9010, 9409]] },
  {
    slug: 'santa-fe',
    name: 'Santa Fe',
    cpaLetter: 'S',
    cpRanges: [
      [2000, 2399],
      [2500, 2649],
      [3000, 3099],
      [3550, 3599],
    ],
  },
  {
    slug: 'santiago-del-estero',
    name: 'Santiago del Estero',
    cpaLetter: 'G',
    cpRanges: [[3740, 3769], [4200, 4399]],
  },
  {
    slug: 'tierra-del-fuego',
    name: 'Tierra del Fuego',
    cpaLetter: 'V',
    cpRanges: [[9410, 9431]],
  },
  { slug: 'tucuman', name: 'Tucumán', cpaLetter: 'T', cpRanges: [[4000, 4199]] },
];

export const CABA_NEIGHBORHOODS: string[] = [
  'Agronomía',
  'Almagro',
  'Balvanera',
  'Barracas',
  'Belgrano',
  'Boedo',
  'Caballito',
  'Chacarita',
  'Coghlan',
  'Colegiales',
  'Constitución',
  'Flores',
  'Floresta',
  'La Boca',
  'La Paternal',
  'Liniers',
  'Mataderos',
  'Monte Castro',
  'Montserrat',
  'Nueva Pompeya',
  'Núñez',
  'Palermo',
  'Parque Avellaneda',
  'Parque Chacabuco',
  'Parque Chas',
  'Parque Patricios',
  'Puerto Madero',
  'Recoleta',
  'Retiro',
  'Saavedra',
  'San Cristóbal',
  'San Nicolás',
  'San Telmo',
  'Vélez Sársfield',
  'Versalles',
  'Villa Crespo',
  'Villa del Parque',
  'Villa Devoto',
  'Villa General Mitre',
  'Villa Lugano',
  'Villa Luro',
  'Villa Ortúzar',
  'Villa Pueyrredón',
  'Villa Real',
  'Villa Riachuelo',
  'Villa Santa Rita',
  'Villa Soldati',
  'Villa Urquiza',
];

export const COUNTRIES: string[] = ['Argentina'];

export function findProvinceByNameOrSlug(query: string): ArgentinaProvince | undefined {
  const norm = query
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  return ARGENTINA_PROVINCES.find(
    (p) =>
      p.slug === norm ||
      p.name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '') === norm
  );
}
