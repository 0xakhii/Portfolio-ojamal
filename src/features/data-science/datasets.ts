// Curated Gapminder benchmark series matching DataTable/ex01-ex03 CSV schemas,
// plus pure-TypeScript mirrors of DOD/ex00/statistics.py and Array/ex05/pimp_image.py.

export interface LifePoint {
  year: number;
  morocco: number;
}

export interface PopulationPoint {
  year: number;
  moroccoRaw: string;
  algeriaRaw: string;
  morocco: number;
  algeria: number;
}

export interface ProjectionPoint {
  country: string;
  region: string;
  gdp: number;
  life: number;
}

export function parseGapminderValue(raw: string | number): number {
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : NaN;
  const text = raw.trim();
  if (!text) return NaN;
  const suffix = text.slice(-1).toLowerCase();
  let mult = 1;
  let numPart = text;
  if (suffix === "k") {
    mult = 1_000;
    numPart = text.slice(0, -1);
  } else if (suffix === "m") {
    mult = 1_000_000;
    numPart = text.slice(0, -1);
  } else if (suffix === "b") {
    mult = 1_000_000_000;
    numPart = text.slice(0, -1);
  }
  const v = Number(numPart);
  return Number.isFinite(v) ? v * mult : NaN;
}

// Curated Gapminder benchmark series for DataTable/ex01 (Morocco life expectancy, years).
export const MOROCCO_LIFE_EXPECTANCY: LifePoint[] = [
  { year: 1800, morocco: 31.6 },
  { year: 1825, morocco: 31.6 },
  { year: 1850, morocco: 31.7 },
  { year: 1875, morocco: 31.8 },
  { year: 1900, morocco: 32.0 },
  { year: 1925, morocco: 33.4 },
  { year: 1950, morocco: 45.7 },
  { year: 1960, morocco: 48.8 },
  { year: 1970, morocco: 53.0 },
  { year: 1980, morocco: 58.2 },
  { year: 1990, morocco: 64.7 },
  { year: 2000, morocco: 68.7 },
  { year: 2010, morocco: 72.1 },
  { year: 2020, morocco: 73.9 },
  { year: 2030, morocco: 75.8 },
  { year: 2040, morocco: 77.5 },
  { year: 2050, morocco: 79.1 },
];

// Curated Gapminder benchmark series for DataTable/ex02 (Morocco vs Algeria, parsed from K/M).
const RAW_POP_SERIES: Array<{ year: number; ma: string; dz: string }> = [
  { year: 1800, ma: "2.6M", dz: "2.5M" },
  { year: 1825, ma: "2.8M", dz: "2.6M" },
  { year: 1850, ma: "3.1M", dz: "2.9M" },
  { year: 1875, ma: "3.9M", dz: "3.7M" },
  { year: 1900, ma: "5.1M", dz: "4.7M" },
  { year: 1925, ma: "6.5M", dz: "6.0M" },
  { year: 1950, ma: "8.95M", dz: "8.87M" },
  { year: 1960, ma: "12.3M", dz: "11.1M" },
  { year: 1970, ma: "16.0M", dz: "14.5M" },
  { year: 1980, ma: "19.8M", dz: "19.2M" },
  { year: 1990, ma: "24.8M", dz: "25.8M" },
  { year: 2000, ma: "28.8M", dz: "31.0M" },
  { year: 2010, ma: "32.3M", dz: "36.0M" },
  { year: 2020, ma: "36.9M", dz: "43.9M" },
  { year: 2030, ma: "40.2M", dz: "49.2M" },
  { year: 2040, ma: "42.7M", dz: "53.8M" },
  { year: 2050, ma: "44.4M", dz: "57.6M" },
];

export const MAGHREB_POPULATION: PopulationPoint[] = RAW_POP_SERIES.map(
  (row) => ({
    year: row.year,
    moroccoRaw: row.ma,
    algeriaRaw: row.dz,
    morocco: parseGapminderValue(row.ma) / 1_000_000,
    algeria: parseGapminderValue(row.dz) / 1_000_000,
  }),
);

// Curated Gapminder 1900 cross-country benchmark points for DataTable/ex03 (log GDP vs life expectancy).
export const PROJECTION_1900: ProjectionPoint[] = [
  { country: "United Kingdom", region: "Europe", gdp: 6150, life: 45.6 },
  { country: "United States", region: "Americas", gdp: 5620, life: 47.3 },
  { country: "Switzerland", region: "Europe", gdp: 5110, life: 48.2 },
  { country: "Netherlands", region: "Europe", gdp: 4650, life: 49.0 },
  { country: "Germany", region: "Europe", gdp: 4120, life: 44.4 },
  { country: "France", region: "Europe", gdp: 3940, life: 45.0 },
  { country: "Sweden", region: "Europe", gdp: 3420, life: 52.3 },
  { country: "Argentina", region: "Americas", gdp: 3790, life: 38.0 },
  { country: "Italy", region: "Europe", gdp: 2490, life: 41.6 },
  { country: "Spain", region: "Europe", gdp: 2430, life: 34.8 },
  { country: "Japan", region: "Asia", gdp: 1620, life: 38.6 },
  { country: "Russia", region: "Europe", gdp: 1680, life: 31.2 },
  { country: "Mexico", region: "Americas", gdp: 1580, life: 29.5 },
  { country: "Brazil", region: "Americas", gdp: 980, life: 30.8 },
  { country: "Egypt", region: "Africa", gdp: 1120, life: 32.1 },
  { country: "Morocco", region: "Africa", gdp: 860, life: 32.0 },
  { country: "Algeria", region: "Africa", gdp: 1180, life: 30.4 },
  { country: "Tunisia", region: "Africa", gdp: 1090, life: 31.8 },
  { country: "Turkey", region: "Asia", gdp: 1320, life: 32.4 },
  { country: "India", region: "Asia", gdp: 820, life: 23.8 },
  { country: "China", region: "Asia", gdp: 740, life: 30.0 },
  { country: "Nigeria", region: "Africa", gdp: 610, life: 26.0 },
  { country: "Indonesia", region: "Asia", gdp: 950, life: 29.2 },
  { country: "Norway", region: "Europe", gdp: 2640, life: 54.0 },
];

export interface StatsSummary {
  count: number;
  mean: number;
  median: number;
  q1: number;
  q3: number;
  variance: number;
  std: number;
  min: number;
  max: number;
}

// Mirrors DOD/ex00/statistics.py formulas exactly.
export function computeStatistics(rawValues: number[]): StatsSummary | null {
  const values = rawValues.filter((n) => Number.isFinite(n));
  if (values.length === 0) return null;

  const sorted = [...values].sort((a, b) => a - b);
  const n = values.length;
  const mean = values.reduce((acc, v) => acc + v, 0) / n;
  const mid = Math.floor(n / 2);
  const median =
    n % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;

  const interp = (percentile: number) => {
    const pos = percentile * (n - 1);
    const low = Math.floor(pos);
    const high = low + 1 < n ? low + 1 : low;
    const frac = pos - low;
    return sorted[low] + frac * (sorted[high] - sorted[low]);
  };

  const variance = values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / n;
  return {
    count: n,
    mean,
    median,
    q1: interp(0.25),
    q3: interp(0.75),
    variance,
    std: Math.sqrt(variance),
    min: sorted[0],
    max: sorted[n - 1],
  };
}

export type ImageFilterId =
  | "original"
  | "invert"
  | "red"
  | "green"
  | "blue"
  | "grey"
  | "transpose"
  | "zoom";

export interface ChannelMeans {
  width: number;
  height: number;
  meanR: number;
  meanG: number;
  meanB: number;
}

// Applies Array/ex04-ex05 transforms over an RGBA ImageData buffer and returns output buffer + channel means.
export function applyArrayTransform(
  src: ImageData,
  filter: ImageFilterId,
): { out: ImageData; stats: ChannelMeans } {
  const { width: sw, height: sh, data: sdata } = src;

  let outW = sw;
  let outH = sh;
  if (filter === "transpose") {
    outW = sh;
    outH = sw;
  }

  const outData = new Uint8ClampedArray(outW * outH * 4);
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;

  for (let y = 0; y < outH; ++y) {
    for (let x = 0; x < outW; ++x) {
      let sx = x;
      let sy = y;
      if (filter === "transpose") {
        sx = y;
        sy = x;
      } else if (filter === "zoom") {
        sx = Math.floor(sw * 0.25 + x * 0.5);
        sy = Math.floor(sh * 0.25 + y * 0.5);
      }

      const si = (sy * sw + sx) * 4;
      let r = sdata[si];
      let g = sdata[si + 1];
      let b = sdata[si + 2];

      if (filter === "invert") {
        r = 255 - r;
        g = 255 - g;
        b = 255 - b;
      } else if (filter === "red") {
        g = 0;
        b = 0;
      } else if (filter === "green") {
        r = 0;
        b = 0;
      } else if (filter === "blue") {
        r = 0;
        g = 0;
      } else if (filter === "grey") {
        const grey = Math.round((r + g + b) / 3);
        r = grey;
        g = grey;
        b = grey;
      }

      const di = (y * outW + x) * 4;
      outData[di] = r;
      outData[di + 1] = g;
      outData[di + 2] = b;
      outData[di + 3] = sdata[si + 3];

      sumR += r;
      sumG += g;
      sumB += b;
    }
  }

  const totalPx = Math.max(1, outW * outH);
  return {
    out: new ImageData(outData, outW, outH),
    stats: {
      width: outW,
      height: outH,
      meanR: sumR / totalPx,
      meanG: sumG / totalPx,
      meanB: sumB / totalPx,
    },
  };
}
