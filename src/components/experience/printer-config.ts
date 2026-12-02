/**
 * Misure della stampante nello spazio 3D (1 unità ≈ 10 cm).
 * Se sostituisci il placeholder con /public/models/a1mini.glb e il pezzo non
 * risulta allineato all'ugello, ritocca questi valori.
 */
export const PRINTER = {
  /** quota (y) della superficie del piatto */
  plateTop: 0.585,
  /** distanza verticale tra il braccio (origine del gruppo "Braccio") e la punta dell'ugello */
  nozzleDrop: 0.56,
  /** quota del braccio a riposo */
  armRestY: 1.75,
  /** profondità (z) dell'ugello rispetto al centro del piatto */
  nozzleZ: 0.26,
  /** corsa della testina sull'asse X durante la stampa (± unità) */
  headTravelX: 0.34,
  /** corsa del piatto sull'asse Y della stampante (= z in Three.js) */
  bedTravel: 0.2,
  /** altezza normalizzata del modello GLB */
  targetHeight: 3.9,
} as const;

/** Spessori del portachiavi stampato (esagerati per renderli leggibili). */
export const PART = {
  baseHeight: 0.09,
  logoHeight: 0.05,
} as const;
