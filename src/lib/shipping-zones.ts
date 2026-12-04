/*
 * Copyright 2026 Clancig FullstackWeb
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import type { ShippingSettings, ShippingZoneConfig } from './types';

export type SeedShippingZone = Omit<ShippingZoneConfig, 'id' | '_id' | 'updatedAt'>;
export type SeedShippingSettings = Omit<ShippingSettings, 'id' | '_id' | 'updatedAt'>;

const uniqueSorted = (codes: number[]): number[] =>
  Array.from(new Set(codes)).sort((a, b) => a - b);

export const DEFAULT_SHIPPING_SETTINGS: SeedShippingSettings = {
  key: 'default',
  pickupEnabled: true,
  pickupLabel: 'Retiro en punto de encuentro — Bernal',
  pickupDescription:
    'Sin costo. Coordinamos día, horario y punto de encuentro en Bernal por WhatsApp al confirmar tu pedido.',
};

export const DEFAULT_SHIPPING_ZONES: SeedShippingZone[] = [
  {
    zoneNumber: 1,
    name: 'Zona 1 – Partido de Quilmes',
    description: 'Envío propio desde nuestro vivero en Bernal.',
    pricingMode: 'fixed',
    basePrice: 0,
    pricePerKg: 0,
    minWeightKg: 0,
    maxWeightKg: 20,
    extraKgPrice: null,
    overweightPolicy: 'block_manual',
    maxPackageLengthCm: null,
    maxPackageWidthCm: null,
    maxPackageHeightCm: null,
    freeShippingMinAmount: 0,
    minOrderAmount: null,
    isDefault: false,
    isActive: true,
    postalCodes: uniqueSorted([
      1876, // Bernal / Don Bosco
      1878, // Quilmes Centro / Don Bosco
      1879, // Quilmes Oeste
      1881, // San Francisco Solano / Villa La Florida
      1882, // Ezpeleta
    ]),
    coverageSummary: [
      'Bernal y Don Bosco (1876)',
      'Quilmes Centro y Oeste (1878, 1879)',
      'San Fco. Solano y Villa La Florida (1881)',
      'Ezpeleta (1882)',
    ],
  },
  {
    zoneNumber: 2,
    name: 'Zona 2 – GBA cercano',
    description: 'Entrega en vehículo propio coordinando día y franja horaria.',
    pricingMode: 'fixed',
    basePrice: 16400,
    pricePerKg: 0,
    minWeightKg: 0,
    maxWeightKg: 5,
    extraKgPrice: null,
    overweightPolicy: 'block_manual',
    maxPackageLengthCm: null,
    maxPackageWidthCm: null,
    maxPackageHeightCm: null,
    freeShippingMinAmount: 30000,
    minOrderAmount: null,
    isDefault: false,
    isActive: true,
    postalCodes: uniqueSorted([
      // Avellaneda
      1870, 1871, 1872, 1873, 1874, 1875,
      // Lanús
      1822, 1823, 1824, 1825, 1826,
      // Lomas de Zamora (incl. Villa Fiorito 1821 e Ing. Budge 1831)
      1821, 1828, 1831, 1832, 1833, 1834, 1836, 1838,
      // Almirante Brown (incl. José Mármol 1845 y Glew 1856)
      1845, 1846, 1847, 1849, 1850, 1852, 1854, 1856,
      // Florencio Varela
      1888, 1889, 1890,
      // Berazategui
      1884, 1885, 1886, 1891, 1893, 1894,
    ]),
    coverageSummary: [
      'Avellaneda (Completo)',
      'Lanús (Completo)',
      'Lomas de Zamora (Banfield, Lomas, Temperley, Fiorito, etc.)',
      'Alte. Brown (Adrogué, José Mármol, Burzaco, Calzada, Glew, etc.)',
      'Berazategui (Centro, Hudson, Plátanos, Ranelagh, etc.)',
      'Florencio Varela (Centro, Bosques, Zeballos)',
    ],
  },
  {
    zoneNumber: 3,
    name: 'Zona 3 – AMBA extendido',
    description: 'Envío embalado y protegido mediante flete o correo.',
    pricingMode: 'per_kg',
    basePrice: 0,
    pricePerKg: 11130,
    minWeightKg: 2,
    maxWeightKg: 20,
    extraKgPrice: null,
    overweightPolicy: 'block_manual',
    maxPackageLengthCm: 100,
    maxPackageWidthCm: 60,
    maxPackageHeightCm: 60,
    freeShippingMinAmount: 50000,
    minOrderAmount: null,
    isDefault: false,
    isActive: true,
    postalCodes: uniqueSorted([
      // CABA (rango real 1000 a 1440)
      ...Array.from({ length: 441 }, (_, i) => 1000 + i),
      // GBA Norte (incl. Escobar 1625, Pilar 1629, Tigre 1648/1649)
      1602, 1603, 1604, 1605, 1606, 1607, 1609, 1610, 1611, 1613, 1614, 1615,
      1616, 1617, 1618, 1619, 1620, 1621, 1625, 1627, 1629, 1631, 1636, 1638,
      1640, 1641, 1642, 1643, 1644, 1646, 1647, 1648, 1649,
      // GBA Oeste / Noroeste (incl. San Miguel, Bella Vista, José C. Paz, Villa Tesei, Lomas del Mirador, Virrey del Pino)
      1650, 1651, 1653, 1655, 1657, 1661, 1663, 1665, 1667, 1669, 1672, 1674,
      1676, 1678, 1682, 1684, 1686, 1688, 1702, 1704, 1706, 1708, 1712, 1713,
      1714, 1716, 1718, 1722, 1723, 1727, 1731, 1736, 1740, 1741, 1742, 1743,
      1744, 1746, 1748, 1752, 1754, 1755, 1757, 1759, 1763, 1765, 1766, 1768,
      1770, 1772, 1773, 1774, 1776, 1778, 1779,
      // Resto GBA Sur (Ezeiza, Monte Grande, El Jagüel, Guernica, Alejandro Korn, San Vicente)
      1804, 1805, 1806, 1807, 1812, 1839, 1842, 1862, 1864, 1865,
      // La Plata, Berisso, Ensenada
      1896, 1897, 1900, 1901, 1902, 1903, 1904, 1906, 1907, 1909, 1910, 1912,
      1913, 1914, 1915, 1916, 1917, 1923, 1925,
    ]),
    coverageSummary: [
      'CABA (Todos los barrios)',
      'GBA Norte (V. López, San Isidro, Tigre, Pilar, Escobar, etc.)',
      'GBA Oeste (Morón, La Matanza, Tres de Febrero, San Miguel, Merlo, Moreno, etc.)',
      'Resto GBA Sur (Ezeiza, Monte Grande, San Vicente, Guernica)',
      'La Plata, Berisso y Ensenada',
    ],
  },
  {
    zoneNumber: 4,
    name: 'Zona 4 – Resto del País',
    description: 'Envío embalado por OCA, Andreani, Correo Argentino o encomiendas.',
    pricingMode: 'per_kg',
    basePrice: 0,
    pricePerKg: 11130,
    minWeightKg: 2,
    maxWeightKg: 20,
    extraKgPrice: null,
    overweightPolicy: 'block_manual',
    maxPackageLengthCm: 100,
    maxPackageWidthCm: 60,
    maxPackageHeightCm: 60,
    freeShippingMinAmount: 50000,
    minOrderAmount: null,
    isDefault: true,
    isActive: true,
    postalCodes: [],
    coverageSummary: [
      'Interior de la Provincia de Buenos Aires (fuera de AMBA)',
      'Todo el interior del país',
    ],
  },
];
