// Geographic lookups for the TAS maps. Coordinates are [longitude, latitude].

export type LonLat = [number, number];

/** Approximate on-land centre of each Philippine administrative region. */
export type IslandGroup = 'Luzon' | 'Visayas' | 'Mindanao';
export const ISLAND_GROUPS: IslandGroup[] = ['Luzon', 'Visayas', 'Mindanao'];
const ISLAND_OF: Record<string, IslandGroup> = {
  NCR: 'Luzon', CAR: 'Luzon', I: 'Luzon', II: 'Luzon', III: 'Luzon', 'IV-A': 'Luzon', MIMAROPA: 'Luzon', V: 'Luzon',
  VI: 'Visayas', NIR: 'Visayas', VII: 'Visayas', VIII: 'Visayas',
  IX: 'Mindanao', X: 'Mindanao', XI: 'Mindanao', XII: 'Mindanao', XIII: 'Mindanao', BARMM: 'Mindanao',
};

const REGION_CENTERS: Record<string, { short: string; at: LonLat }> = {
  NCR: { short: 'NCR', at: [121.02, 14.6] },
  CAR: { short: 'CAR', at: [121.05, 17.3] },
  I: { short: 'I', at: [120.45, 16.75] },
  II: { short: 'II', at: [121.75, 17.35] },
  III: { short: 'III', at: [120.75, 15.45] },
  'IV-A': { short: 'IV-A', at: [121.35, 14.1] },
  MIMAROPA: { short: 'IV-B', at: [121.0, 12.85] },
  V: { short: 'V', at: [123.35, 13.4] },
  VI: { short: 'VI', at: [122.5, 11.1] },
  NIR: { short: 'NIR', at: [122.95, 10.15] },
  VII: { short: 'VII', at: [124.05, 9.95] },
  VIII: { short: 'VIII', at: [124.95, 11.55] },
  IX: { short: 'IX', at: [122.95, 7.85] },
  X: { short: 'X', at: [124.65, 8.3] },
  XI: { short: 'XI', at: [125.65, 7.2] },
  XII: { short: 'XII', at: [124.65, 6.4] },
  XIII: { short: 'XIII', at: [125.8, 8.95] },
  BARMM: { short: 'BARMM', at: [124.15, 7.45] },
};

/** Resolve an API region name (e.g. "Region IV-A (CALABARZON)") to its key in REGION_CENTERS. */
export function regionKey(name: string): string | null {
  const n = name.toUpperCase();
  if (/NCR|NATIONAL CAPITAL/.test(n)) return 'NCR';
  if (/\bCAR\b|CORDILLERA/.test(n)) return 'CAR';
  if (/BARMM|BANGSAMORO|ARMM/.test(n)) return 'BARMM';
  if (/MIMAROPA|IV-B/.test(n)) return 'MIMAROPA';
  if (/\bNIR\b|NEGROS ISLAND/.test(n)) return 'NIR';
  if (/CARAGA/.test(n)) return 'XIII';
  const m = n.match(/REGION\s+([IVX]+(?:-A)?)\b/);
  if (m && REGION_CENTERS[m[1]]) return m[1];
  return null;
}

export const regionGeo = (name: string) => {
  const key = regionKey(name);
  return key ? { key, ...REGION_CENTERS[key], island: ISLAND_OF[key] } : null;
};

/** Origin for flight paths. */
export const MANILA: LonLat = [120.98, 14.6];

/**
 * Country lookup: normalised alias -> label, coordinate, and (when the 1:110m atlas has it)
 * the world-atlas country name used to shade the polygon.
 */
export type WorldRegion = 'Southeast Asia' | 'East Asia' | 'South Asia' | 'Middle East' | 'Europe' | 'Americas' | 'Oceania' | 'Africa';
type Country = { label: string; at: LonLat; atlas?: string; region: WorldRegion };
const COUNTRIES: Record<string, Country> = {
  INDONESIA: { label: 'Indonesia', at: [113.9, -0.8], atlas: 'Indonesia', region: 'Southeast Asia' },
  TAIWAN: { label: 'Taiwan', at: [121.0, 23.7], atlas: 'Taiwan', region: 'East Asia' },
  THAILAND: { label: 'Thailand', at: [101.0, 15.4], atlas: 'Thailand', region: 'Southeast Asia' },
  JAPAN: { label: 'Japan', at: [138.3, 36.2], atlas: 'Japan', region: 'East Asia' },
  USA: { label: 'USA', at: [-98.6, 39.8], atlas: 'United States of America', region: 'Americas' },
  VIETNAM: { label: 'Vietnam', at: [106.3, 16.0], atlas: 'Vietnam', region: 'Southeast Asia' },
  CHINA: { label: 'China', at: [104.2, 35.9], atlas: 'China', region: 'East Asia' },
  SINGAPORE: { label: 'Singapore', at: [103.82, 1.35], region: 'Southeast Asia' },
  HONGKONG: { label: 'Hong Kong', at: [114.17, 22.32], region: 'East Asia' },
  MACAU: { label: 'Macau', at: [113.54, 22.2], region: 'East Asia' },
  SOUTHKOREA: { label: 'South Korea', at: [127.8, 36.4], atlas: 'South Korea', region: 'East Asia' },
  MALAYSIA: { label: 'Malaysia', at: [101.98, 4.2], atlas: 'Malaysia', region: 'Southeast Asia' },
  BRUNEI: { label: 'Brunei', at: [114.73, 4.54], atlas: 'Brunei', region: 'Southeast Asia' },
  CAMBODIA: { label: 'Cambodia', at: [104.99, 12.57], atlas: 'Cambodia', region: 'Southeast Asia' },
  LAOS: { label: 'Laos', at: [102.5, 19.86], atlas: 'Laos', region: 'Southeast Asia' },
  MYANMAR: { label: 'Myanmar', at: [95.96, 21.9], atlas: 'Myanmar', region: 'Southeast Asia' },
  TIMORLESTE: { label: 'Timor-Leste', at: [125.73, -8.87], atlas: 'Timor-Leste', region: 'Southeast Asia' },
  INDIA: { label: 'India', at: [78.96, 20.59], atlas: 'India', region: 'South Asia' },
  AUSTRALIA: { label: 'Australia', at: [133.78, -25.27], atlas: 'Australia', region: 'Oceania' },
  NEWZEALAND: { label: 'New Zealand', at: [174.89, -40.9], atlas: 'New Zealand', region: 'Oceania' },
  CANADA: { label: 'Canada', at: [-106.35, 56.13], atlas: 'Canada', region: 'Americas' },
  UNITEDKINGDOM: { label: 'United Kingdom', at: [-3.44, 55.38], atlas: 'United Kingdom', region: 'Europe' },
  FRANCE: { label: 'France', at: [2.21, 46.23], atlas: 'France', region: 'Europe' },
  GERMANY: { label: 'Germany', at: [10.45, 51.17], atlas: 'Germany', region: 'Europe' },
  NETHERLANDS: { label: 'Netherlands', at: [5.29, 52.13], atlas: 'Netherlands', region: 'Europe' },
  SPAIN: { label: 'Spain', at: [-3.75, 40.46], atlas: 'Spain', region: 'Europe' },
  ITALY: { label: 'Italy', at: [12.57, 41.87], atlas: 'Italy', region: 'Europe' },
  SWITZERLAND: { label: 'Switzerland', at: [8.23, 46.82], atlas: 'Switzerland', region: 'Europe' },
  RUSSIA: { label: 'Russia', at: [105.32, 61.52], atlas: 'Russia', region: 'Europe' },
  UAE: { label: 'UAE', at: [53.85, 23.42], atlas: 'United Arab Emirates', region: 'Middle East' },
  SAUDIARABIA: { label: 'Saudi Arabia', at: [45.08, 23.89], atlas: 'Saudi Arabia', region: 'Middle East' },
  QATAR: { label: 'Qatar', at: [51.18, 25.35], atlas: 'Qatar', region: 'Middle East' },
  TURKEY: { label: 'Türkiye', at: [35.24, 38.96], atlas: 'Turkey', region: 'Europe' },
  ISRAEL: { label: 'Israel', at: [34.85, 31.05], atlas: 'Israel', region: 'Middle East' },
  EGYPT: { label: 'Egypt', at: [30.8, 26.82], atlas: 'Egypt', region: 'Africa' },
  SOUTHAFRICA: { label: 'South Africa', at: [22.94, -30.56], atlas: 'South Africa', region: 'Africa' },
  BRAZIL: { label: 'Brazil', at: [-51.93, -14.24], atlas: 'Brazil', region: 'Americas' },
  MEXICO: { label: 'Mexico', at: [-102.55, 23.63], atlas: 'Mexico', region: 'Americas' },
  AZERBAIJAN: { label: 'Azerbaijan', at: [47.58, 40.14], atlas: 'Azerbaijan', region: 'Europe' },
  ROMANIA: { label: 'Romania', at: [24.97, 45.94], atlas: 'Romania', region: 'Europe' },
};

const ALIASES: Record<string, string> = {
  US: 'USA',
  UNITEDSTATES: 'USA',
  UNITEDSTATESOFAMERICA: 'USA',
  AMERICA: 'USA',
  KOREA: 'SOUTHKOREA',
  REPUBLICOFKOREA: 'SOUTHKOREA',
  UK: 'UNITEDKINGDOM',
  ENGLAND: 'UNITEDKINGDOM',
  GREATBRITAIN: 'UNITEDKINGDOM',
  UNITEDARABEMIRATES: 'UAE',
  DUBAI: 'UAE',
  VIETNAMSOCIALISTREPUBLIC: 'VIETNAM',
  VIETNAMESE: 'VIETNAM',
  HK: 'HONGKONG',
  HONGKONGSAR: 'HONGKONG',
  TURKIYE: 'TURKEY',
  EASTTIMOR: 'TIMORLESTE',
  PRC: 'CHINA',
  PEOPLESREPUBLICOFCHINA: 'CHINA',
};

const norm = (v: string) => v.toUpperCase().normalize('NFD').replace(/[^A-Z]/g, '');
const lookup = (k: string): Country | null => COUNTRIES[ALIASES[k] ?? k] ?? null;

/**
 * Resolve a free-text destination to a country. Tries the whole value, then each comma-separated
 * part from the end ("The Wharton University, Pennsylvania, United States" -> USA), then any
 * multi-word country name contained in the text.
 */
export function countryGeo(name: string): (Country & { exact: boolean }) | null {
  const whole = lookup(norm(name));
  if (whole) return { ...whole, exact: true };
  const parts = name.split(/[,/\-]/).map(norm).filter(Boolean).reverse();
  for (const part of parts) {
    const hit = lookup(part);
    if (hit) return { ...hit, exact: false };
  }
  const n = norm(name);
  const keys = [...Object.keys(COUNTRIES), ...Object.keys(ALIASES)].filter(k => k.length >= 5);
  const k = keys.find(key => n.includes(key));
  return k ? { ...lookup(k)!, exact: false } : null;
}
