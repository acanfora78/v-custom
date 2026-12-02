/**
 * Stato condiviso, mutabile e fuori da React, tra overlay HTML e scena 3D.
 * Viene letto ogni frame: niente re-render.
 */
export const experienceStore = {
  /** progresso di scroll 0..1 del contenitore della home */
  progress: 0,
  /** accensione 0..1 (animata a tempo dopo il caricamento) */
  power: 0,
  /** valori mostrati nell'HUD tecnico */
  hud: { layer: 0, x: 90, y: 90, z: 0, nozzle: 25, bed: 25 },
};

export type ExperienceStore = typeof experienceStore;
