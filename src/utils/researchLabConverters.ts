export interface ConverterUnit {
  id: string;
  label: string;
  /** Fator de conversão para a unidade-base da categoria. */
  toBase: number;
}

export interface ConverterCategory {
  id: string;
  label: string;
  units: ConverterUnit[];
}

export const CONVERTER_CATEGORIES: ConverterCategory[] = [
  {
    id: 'length', label: 'Comprimento',
    units: [
      { id: 'm', label: 'metro (m)', toBase: 1 },
      { id: 'km', label: 'quilômetro (km)', toBase: 1000 },
      { id: 'cm', label: 'centímetro (cm)', toBase: 0.01 },
      { id: 'mm', label: 'milímetro (mm)', toBase: 0.001 },
      { id: 'um', label: 'micrômetro (μm)', toBase: 1e-6 },
      { id: 'nm', label: 'nanômetro (nm)', toBase: 1e-9 },
    ],
  },
  {
    id: 'mass', label: 'Massa',
    units: [
      { id: 'kg', label: 'quilograma (kg)', toBase: 1 },
      { id: 'g', label: 'grama (g)', toBase: 0.001 },
      { id: 'mg', label: 'miligrama (mg)', toBase: 1e-6 },
      { id: 't', label: 'tonelada (t)', toBase: 1000 },
    ],
  },
  {
    id: 'area', label: 'Área',
    units: [
      { id: 'm2', label: 'metro² (m²)', toBase: 1 },
      { id: 'km2', label: 'quilômetro² (km²)', toBase: 1e6 },
      { id: 'cm2', label: 'centímetro² (cm²)', toBase: 1e-4 },
      { id: 'ha', label: 'hectare (ha)', toBase: 10000 },
    ],
  },
  {
    id: 'volume', label: 'Volume',
    units: [
      { id: 'm3', label: 'metro³ (m³)', toBase: 1 },
      { id: 'l', label: 'litro (L)', toBase: 0.001 },
      { id: 'ml', label: 'mililitro (mL)', toBase: 1e-6 },
      { id: 'cm3', label: 'centímetro³ (cm³)', toBase: 1e-6 },
    ],
  },
  {
    id: 'pressure', label: 'Pressão',
    units: [
      { id: 'pa', label: 'pascal (Pa)', toBase: 1 },
      { id: 'kpa', label: 'quilopascal (kPa)', toBase: 1000 },
      { id: 'mpa', label: 'megapascal (MPa)', toBase: 1e6 },
      { id: 'bar', label: 'bar', toBase: 100000 },
      { id: 'atm', label: 'atmosfera (atm)', toBase: 101325 },
      { id: 'psi', label: 'psi', toBase: 6894.76 },
    ],
  },
  {
    id: 'energy', label: 'Energia',
    units: [
      { id: 'j', label: 'joule (J)', toBase: 1 },
      { id: 'kj', label: 'quilojoule (kJ)', toBase: 1000 },
      { id: 'cal', label: 'caloria (cal)', toBase: 4.184 },
      { id: 'kcal', label: 'quilocaloria (kcal)', toBase: 4184 },
      { id: 'ev', label: 'elétron-volt (eV)', toBase: 1.602176634e-19 },
    ],
  },
  {
    id: 'power', label: 'Potência',
    units: [
      { id: 'w', label: 'watt (W)', toBase: 1 },
      { id: 'kw', label: 'quilowatt (kW)', toBase: 1000 },
      { id: 'mw', label: 'megawatt (MW)', toBase: 1e6 },
      { id: 'hp', label: 'cavalo-vapor (HP)', toBase: 745.7 },
    ],
  },
  {
    id: 'force', label: 'Força',
    units: [
      { id: 'n', label: 'newton (N)', toBase: 1 },
      { id: 'kn', label: 'quilonewton (kN)', toBase: 1000 },
      { id: 'kgf', label: 'quilograma-força (kgf)', toBase: 9.80665 },
    ],
  },
  {
    id: 'speed', label: 'Velocidade',
    units: [
      { id: 'ms', label: 'metro/segundo (m/s)', toBase: 1 },
      { id: 'kmh', label: 'quilômetro/hora (km/h)', toBase: 1 / 3.6 },
      { id: 'mph', label: 'milha/hora (mph)', toBase: 0.44704 },
      { id: 'kt', label: 'nó (kt)', toBase: 0.514444 },
    ],
  },
  {
    id: 'frequency', label: 'Frequência',
    units: [
      { id: 'hz', label: 'hertz (Hz)', toBase: 1 },
      { id: 'khz', label: 'quilohertz (kHz)', toBase: 1000 },
      { id: 'mhz', label: 'megahertz (MHz)', toBase: 1e6 },
      { id: 'ghz', label: 'gigahertz (GHz)', toBase: 1e9 },
      { id: 'rpm', label: 'rotações/min (RPM)', toBase: 1 / 60 },
    ],
  },
];

export function convertUnit(categoryId: string, fromUnitId: string, toUnitId: string, value: number): number {
  const category = CONVERTER_CATEGORIES.find((c) => c.id === categoryId);
  if (!category) throw new Error('Categoria de conversão desconhecida.');
  const fromUnit = category.units.find((u) => u.id === fromUnitId);
  const toUnit = category.units.find((u) => u.id === toUnitId);
  if (!fromUnit || !toUnit) throw new Error('Unidade desconhecida.');
  return (value * fromUnit.toBase) / toUnit.toBase;
}
