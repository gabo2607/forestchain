// Datos reales de la Comunidad Nativa Bélgica (RUC 20527160121)
// Madre de Dios - Tahuamanu - Iñapari
// Fuente: Balance de Extracción PC1, PC2, PC3 (consulta OSINFOR 10/06/2026)

export interface EspecieOsinfor {
  comun: string;
  cientifico: string;
  cites: string | null;
  autorizado: number;
  extraido: number;
  saldo: number;
}

// Balance de Extracción PC3 (RGR N° 1120-2025-GOREMAD-GRFFS, Plan 77855)
export const ESPECIES_PC3: EspecieOsinfor[] = [
  { comun: 'Cedro', cientifico: 'Cedrela odorata', cites: 'Apéndice III', autorizado: 94.521, extraido: 52.637, saldo: 41.884 },
  { comun: 'Shihuahuaco', cientifico: 'Dipteryx ferrea', cites: null, autorizado: 3197.063, extraido: 3400.174, saldo: -203.111 },
  { comun: 'Manchinga', cientifico: 'Brosimum guianense', cites: null, autorizado: 1874.307, extraido: 1498.792, saldo: 375.515 },
  { comun: 'Ishpingo', cientifico: 'Amburana acreana', cites: null, autorizado: 742.819, extraido: 416.670, saldo: 326.149 },
  { comun: 'Capirona', cientifico: 'Calycophyllum spruceanum', cites: null, autorizado: 504.014, extraido: 205.509, saldo: 298.505 },
  { comun: 'Catahua', cientifico: 'Hura crepitans', cites: null, autorizado: 2256.746, extraido: 1452.774, saldo: 803.972 },
  { comun: 'Quinilla', cientifico: 'Manilkara bidentata', cites: null, autorizado: 867.756, extraido: 466.484, saldo: 401.272 },
  { comun: 'Mashonaste', cientifico: 'Clarisia racemosa', cites: null, autorizado: 1498.715, extraido: 1245.754, saldo: 252.961 },
];

// Balance PC1 (Plan 77853) - incluye Caoba
export const ESPECIES_PC1: EspecieOsinfor[] = [
  { comun: 'Caoba', cientifico: 'Swietenia macrophylla', cites: 'Apéndice II', autorizado: 27.673, extraido: 0, saldo: 27.673 },
  { comun: 'Cedro', cientifico: 'Cedrela odorata', cites: 'Apéndice III', autorizado: 19.814, extraido: 10.431, saldo: 9.383 },
  { comun: 'Shihuahuaco', cientifico: 'Dipteryx ferrea', cites: null, autorizado: 1615.744, extraido: 713.138, saldo: 902.606 },
  { comun: 'Ishpingo', cientifico: 'Amburana acreana', cites: null, autorizado: 589.451, extraido: 148.611, saldo: 440.840 },
  { comun: 'Capirona', cientifico: 'Calycophyllum spruceanum', cites: null, autorizado: 349.614, extraido: 73.182, saldo: 276.432 },
];

export const TODAS_ESPECIES: EspecieOsinfor[] = [
  ...ESPECIES_PC1,
  ...ESPECIES_PC3,
  // Especie para demo en vivo en Piura (no forma parte del Balance de Extracción de Bélgica)
  { comun: 'Algarrobo', cientifico: 'Prosopis pallida', cites: null, autorizado: 0, extraido: 0, saldo: 0 },
].filter((e, i, arr) => arr.findIndex(x => x.comun === e.comun) === i);

export interface ParcelaOsinfor {
  id: string;
  nombre: string;
  emoji: string;
  region: string;
  planId: string;
  resolucion: string;
  area: number;
  estado: 'verificado' | 'pendiente';
  osinfor: boolean;
  eudr: boolean;
  coords: [number, number][];
  center: [number, number];
  color: string;
}

// Coordenadas reales aproximadas - Río Acre Km 28, Comunidad Nativa Bélgica, Tahuamanu, Madre de Dios
export const PARCELAS_BELGICA: ParcelaOsinfor[] = [
  {
    id: 'PC1',
    nombre: 'Parcela de Corta 1 — Bélgica',
    emoji: '🌳',
    region: 'Madre de Dios — Tahuamanu — Iñapari',
    planId: '77853',
    resolucion: 'RGR N° 1120-2025-GOREMAD-GRFFS (PC1)',
    area: 1400.0,
    estado: 'verificado',
    osinfor: true,
    eudr: true,
    coords: [[-10.93, -69.10], [-10.93, -69.04], [-10.97, -69.04], [-10.97, -69.10]],
    center: [-10.95, -69.07],
    color: '#2ecc71',
  },
  {
    id: 'PC2',
    nombre: 'Parcela de Corta 2 — Bélgica',
    emoji: '🌲',
    region: 'Madre de Dios — Tahuamanu — Iñapari',
    planId: '77854',
    resolucion: 'RGR N° 1120-2025-GOREMAD-GRFFS (PC2)',
    area: 2699.4,
    estado: 'verificado',
    osinfor: true,
    eudr: true,
    coords: [[-10.97, -69.10], [-10.97, -69.02], [-11.02, -69.02], [-11.02, -69.10]],
    center: [-11.00, -69.06],
    color: '#2ecc71',
  },
  {
    id: 'PC3',
    nombre: 'Parcela de Corta 3 — Bélgica',
    emoji: '🌴',
    region: 'Madre de Dios — Tahuamanu — Iñapari',
    planId: '77855',
    resolucion: 'RGR N° 1120-2025-GOREMAD-GRFFS (PC3)',
    area: 2691.2,
    estado: 'pendiente', // saldo negativo en Shihuahuaco -> requiere revisión
    osinfor: false,
    eudr: false,
    coords: [[-11.02, -69.10], [-11.02, -69.00], [-11.08, -69.00], [-11.08, -69.10]],
    center: [-11.05, -69.05],
    color: '#f39c12',
  },
];

// Título Habilitante - estado público (trazabilidad.osinfor.gob.pe)
export interface TituloHabilitante {
  numero: string;
  ruc: string;
  titular: string;
  representanteLegal: string;
  estado: 'VIGENTE' | 'NO-VIGENTE';
  observatorio: 'VERDE' | 'ROJO';
}

export const TITULOS_DEMO: TituloHabilitante[] = [
  {
    numero: '17-TAH/P-MAD-D-009-13',
    ruc: '20527160121',
    titular: 'COMUNIDAD NATIVA BELGICA',
    representanteLegal: 'LOPEZ AÑEZ ILSON',
    estado: 'NO-VIGENTE',
    observatorio: 'VERDE',
  },
  {
    numero: 'GOREMAD-GRRNYGA-DRFFS/DFFS-TAH/P-MAD-D-008-15',
    ruc: '20527160121',
    titular: 'COMUNIDAD NATIVA BELGICA',
    representanteLegal: 'LOPEZ AÑEZ ILSON',
    estado: 'VIGENTE',
    observatorio: 'VERDE',
  },
];
