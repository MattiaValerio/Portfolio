/** Elenco fisso dei Colleghi. */
export const COLLEGHI = [
  { id: "mattia", nome: "Mattia" },
  { id: "paolo", nome: "Paolo" },
  { id: "christian", nome: "Christian" },
  { id: "giuseppe", nome: "Giuseppe" },
  { id: "marco-n", nome: "Marco N" },
  { id: "livio", nome: "Livio" },
  { id: "marco-b", nome: "Marco B" },
  { id: "elisa", nome: "Elisa" },
  { id: "rodi", nome: "Rodi" },
  { id: "cinzia", nome: "Cinzia" },
];

/** Elenco fisso degli Articoli che possono mancare. */
export const ARTICOLI = [
  { id: "caffe", nome: "Caffè" },
  { id: "deca", nome: "Caffè deca" },
  { id: "orzo", nome: "Caffè d'orzo" },
  { id: "the", nome: "Tè" },
  { id: "zucchero", nome: "Zucchero" },
  { id: "latte", nome: "Latte" },
  { id: "palette", nome: "Palette per caffè" },
  { id: "bicchieri-caffe", nome: "Bicchieri da caffè" },
  { id: "bicchieri-the", nome: "Bicchieri da tè" },
  { id: "piatti", nome: "Piatti" },
  { id: "posate", nome: "Posate" },
  { id: "cucchiai", nome: "Cucchiai" },
  { id: "stuzzicadenti", nome: "Stuzzicadenti" },
  { id: "salviette", nome: "Salviette" },
  { id: "tovaglioli", nome: "Tovaglioli" },
  { id: "acqua", nome: "Casse d'acqua" },
  { id: "spray-tavolo", nome: "Spray pulizia tavolo" },
  { id: "sacchi-plastica", nome: "Sacchi plastica" },
  { id: "sacchi-secco", nome: "Sacchi secco" },
] as const;

export const SCADENZA_MS = 7 * 24 * 60 * 60 * 1000;
export const LIMITE_ORARIO = 10;
export const ORA_MS = 60 * 60 * 1000;

export const findCollega = (id: string) => COLLEGHI.find((c) => c.id === id);
export const findArticolo = (id: string) => ARTICOLI.find((a) => a.id === id);
